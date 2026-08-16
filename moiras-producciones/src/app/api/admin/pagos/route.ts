import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { resolverContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";
import { calcularEstadoHitos } from "@/lib/pagos/calcularEstadoHitos";
import { notificarPagoRegistrado } from "@/lib/email/notificar-pago";
import { MEDIOS_PAGO } from "@/types";
import type { ContratoHito, Pago } from "@/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const pagoSchema = z.object({
  contrato_id: z.string().uuid(),
  monto: z.coerce.number().positive("El monto debe ser mayor a 0"),
  fecha_pago: z.string().trim().min(1, "La fecha es obligatoria"),
  medio_pago: z.enum(MEDIOS_PAGO),
  referencia: z.string().trim().min(1, "La referencia es obligatoria"),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("pagos", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para registrar pagos" },
      { status: permiso.status }
    );
  }

  const formData = await request.formData();
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json({ error: "Adjunta el comprobante de pago" }, { status: 400 });
  }
  if (archivo.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "El archivo no puede superar 10MB" }, { status: 400 });
  }

  const parsed = pagoSchema.safeParse({
    contrato_id: formData.get("contrato_id"),
    monto: formData.get("monto"),
    fecha_pago: formData.get("fecha_pago"),
    medio_pago: formData.get("medio_pago"),
    referencia: formData.get("referencia"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: contrato } = await admin
    .from("contratos")
    .select("id, cotizacion_id, token")
    .eq("id", parsed.data.contrato_id)
    .maybeSingle();

  if (!contrato) {
    return NextResponse.json({ error: "Contrato no encontrado" }, { status: 404 });
  }

  const extension = archivo.name.split(".").pop() ?? "bin";
  const path = `${contrato.id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await admin.storage
    .from("pagos-comprobantes")
    .upload(path, await archivo.arrayBuffer(), { contentType: archivo.type });

  if (uploadError) {
    console.error("Error subiendo comprobante de pago:", uploadError);
    return NextResponse.json({ error: "No se pudo subir el comprobante" }, { status: 500 });
  }

  const { data: pago, error: insertError } = await admin
    .from("pagos")
    .insert({
      contrato_id: contrato.id,
      monto: parsed.data.monto,
      fecha_pago: parsed.data.fecha_pago,
      medio_pago: parsed.data.medio_pago,
      referencia: parsed.data.referencia,
      comprobante_path: path,
      registrado_por: permiso.userId,
    })
    .select("id")
    .single();

  if (insertError || !pago) {
    console.error("Error guardando pago:", insertError);
    await admin.storage.from("pagos-comprobantes").remove([path]);
    return NextResponse.json({ error: "No se pudo guardar el pago" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "contrato",
    entidad_id: contrato.id,
    tipo: "pago_registrado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { monto: parsed.data.monto, medio_pago: parsed.data.medio_pago },
  });

  // La notificación al cliente es best-effort y no debe demorar la
  // respuesta de quien registró el pago — mismo patrón que el resto del
  // sistema (copia de contrato firmado, etc.).
  after(async () => {
    try {
      const { data: cotizacion } = await admin
        .from("cotizaciones")
        .select("nombre_cliente, email, asignado_a")
        .eq("id", contrato.cotizacion_id)
        .maybeSingle();

      if (!cotizacion?.email) return;

      const [{ data: hitos }, { data: pagos }] = await Promise.all([
        admin.from("contrato_hitos").select("*").eq("contrato_id", contrato.id).order("orden"),
        admin.from("pagos").select("*").eq("contrato_id", contrato.id),
      ]);

      const hitosConEstado = calcularEstadoHitos(
        (hitos ?? []) as ContratoHito[],
        (pagos ?? []) as Pago[]
      );

      const contacto = await resolverContactoEjecutivo(admin, cotizacion.asignado_a);

      await notificarPagoRegistrado({
        to: cotizacion.email,
        nombreCliente: cotizacion.nombre_cliente,
        montoPago: parsed.data.monto,
        hitos: hitosConEstado,
        linkVerOnline: `${SITE_URL}/contrato/${contrato.token}`,
        contacto,
      });
    } catch (err) {
      console.error("Error enviando notificación de pago:", err);
    }
  });

  return NextResponse.json({ success: true, id: pago.id });
}
