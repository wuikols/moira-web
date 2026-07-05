import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { getDatosEmpresa } from "@/lib/config-sitio";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const contratoSchema = z.object({
  propuesta_id: z.string().uuid(),
  hitos: z
    .array(
      z.object({
        descripcion: z.string().trim().min(1),
        monto: z.number().min(0),
        fecha_vencimiento: z.string().optional(),
      })
    )
    .min(1, "Agrega al menos un hito de pago"),
  politica_cancelacion_cliente: z.string().trim().min(1),
  mensaje_cliente: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("contratos", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para generar contratos" },
      { status: permiso.status }
    );
  }

  const empresa = await getDatosEmpresa();
  if (!empresa) {
    console.error("Faltan los datos legales de la empresa (Ajustes → Empresa y sitio, o env)");
    return NextResponse.json(
      { error: "El sistema no tiene configurados los datos legales de la empresa. Complétalos en Ajustes → Empresa y sitio." },
      { status: 500 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = contratoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { propuesta_id, hitos, politica_cancelacion_cliente, mensaje_cliente } = parsed.data;
  const admin = createAdminClient();

  const { data: propuesta, error: propuestaError } = await admin
    .from("propuestas")
    .select("id, cotizacion_id, numero_version, monto_total, estado")
    .eq("id", propuesta_id)
    .single();

  if (propuestaError || !propuesta) {
    return NextResponse.json({ error: "Propuesta no encontrada" }, { status: 404 });
  }

  if (propuesta.estado !== "aprobada") {
    return NextResponse.json(
      { error: "Solo se puede generar un contrato desde una propuesta aprobada" },
      { status: 409 }
    );
  }

  const { data: cotizacion, error: cotizacionError } = await admin
    .from("cotizaciones")
    .select("id, email, nombre_cliente, nombre_pareja, tipo_evento")
    .eq("id", propuesta.cotizacion_id)
    .single();

  if (cotizacionError || !cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  const { data: ultimaVersion } = await admin
    .from("contratos")
    .select("numero_version")
    .eq("cotizacion_id", propuesta.cotizacion_id)
    .order("numero_version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const numeroVersion = (ultimaVersion?.numero_version ?? 0) + 1;

  const { data: contrato, error: contratoError } = await admin
    .from("contratos")
    .insert({
      propuesta_id,
      cotizacion_id: propuesta.cotizacion_id,
      numero_version: numeroVersion,
      estado: "generado",
      monto_total: propuesta.monto_total,
      mensaje_cliente: mensaje_cliente || null,
      politica_cancelacion_cliente,
      generado_por: permiso.userId,
      enviado_en: new Date().toISOString(),
    })
    .select("id, token")
    .single();

  if (contratoError || !contrato) {
    console.error("Error creando contrato:", contratoError);
    return NextResponse.json({ error: "No se pudo crear el contrato" }, { status: 500 });
  }

  const { error: hitosError } = await admin.from("contrato_hitos").insert(
    hitos.map((h, i) => ({
      contrato_id: contrato.id,
      descripcion: h.descripcion,
      monto: h.monto,
      fecha_vencimiento: h.fecha_vencimiento || null,
      orden: i,
    }))
  );

  if (hitosError) {
    console.error("Error guardando hitos de pago:", hitosError);
    return NextResponse.json({ error: "No se pudieron guardar los hitos de pago" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "contrato",
    entidad_id: contrato.id,
    tipo: "contrato_generado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cotizacion_id: propuesta.cotizacion_id, numero_version: numeroVersion },
  });

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const link = `${SITE_URL}/contrato/${contrato.token}`;

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: `Tu contrato para tu ${cotizacion.tipo_evento} — Moiras Producciones`,
      html: buildEmailContrato({
        nombreCliente: cotizacion.nombre_cliente,
        nombrePareja: cotizacion.nombre_pareja,
        mensajeCliente: mensaje_cliente,
        link,
      }),
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json({ success: true, id: contrato.id, token: contrato.token });
}

function buildEmailContrato({
  nombreCliente,
  nombrePareja,
  mensajeCliente,
  link,
}: {
  nombreCliente: string;
  nombrePareja?: string | null;
  mensajeCliente?: string;
  link: string;
}) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#DB2777">Moiras Producciones</h1>
      <p>Hola <strong>${nombreCliente}${nombrePareja ? ` & ${nombrePareja}` : ""}</strong>,</p>
      <p>Ya está listo tu contrato de servicios. Puedes revisarlo y firmarlo electrónicamente desde este link.</p>
      ${mensajeCliente ? `<p style="background:#FDF2F8;padding:12px 16px;border-radius:8px">${mensajeCliente.replace(/\n/g, "<br>")}</p>` : ""}
      <p style="text-align:center;margin:32px 0">
        <a href="${link}" style="background:#DB2777;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold">Ver y firmar contrato</a>
      </p>
      <p style="color:#888;font-size:13px">Para firmar, te vamos a pedir tu RUT y un código de verificación que llegará a este mismo correo.</p>
      <br>
      <p>Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
    </div>
  `;
}
