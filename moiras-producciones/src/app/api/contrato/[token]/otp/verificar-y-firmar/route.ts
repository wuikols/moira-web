import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { hashCodigoOtp, OTP_MAX_INTENTOS } from "@/lib/contratos/otp";
import { crearProyectoYOciDesdeContrato } from "@/lib/contratos/automatizacion";
import { renderContratoPdfBuffer } from "@/lib/pdf/render-contrato";
import { enviarCopiaDocumentoPDF } from "@/lib/email/enviar-copia-documento";
import { resolverContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const verificarSchema = z.object({
  codigo: z.string().trim().regex(/^\d{6}$/, "El código debe tener 6 dígitos"),
});

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = verificarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "El código debe tener 6 dígitos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = request.headers.get("user-agent");

  if (await excedeLimiteEnvios(admin, ip, ["contrato_otp_intento"])) {
    return NextResponse.json(
      { error: "Demasiados intentos. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  const { data: contrato, error } = await admin
    .from("contratos")
    .select("id, estado, contenido_html, hash_documento, cotizacion_id")
    .eq("token", token)
    .single();

  if (error || !contrato) {
    return NextResponse.json({ error: "Contrato no encontrado" }, { status: 404 });
  }

  if (contrato.estado === "firmado") {
    return NextResponse.json({ error: "Este contrato ya fue firmado" }, { status: 409 });
  }

  if (!contrato.contenido_html || !contrato.hash_documento) {
    return NextResponse.json({ error: "Primero debes confirmar tu RUT" }, { status: 400 });
  }

  const { data: otp } = await admin
    .from("contrato_otps")
    .select("id, codigo_hash, expira_en, usado, intentos")
    .eq("contrato_id", contrato.id)
    .eq("usado", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otp || new Date(otp.expira_en) < new Date()) {
    return NextResponse.json(
      { error: "Tu código expiró o no has pedido uno. Solicita uno nuevo." },
      { status: 400 }
    );
  }

  if (otp.intentos >= OTP_MAX_INTENTOS) {
    await admin.from("contrato_otps").update({ usado: true }).eq("id", otp.id);
    return NextResponse.json(
      { error: "Demasiados intentos con este código. Solicita uno nuevo." },
      { status: 400 }
    );
  }

  if (hashCodigoOtp(parsed.data.codigo) !== otp.codigo_hash) {
    await admin
      .from("contrato_otps")
      .update({ intentos: otp.intentos + 1 })
      .eq("id", otp.id);
    return NextResponse.json({ error: "Código incorrecto" }, { status: 400 });
  }

  await admin.from("contrato_otps").update({ usado: true }).eq("id", otp.id);

  const { data: cotizacion } = await admin
    .from("cotizaciones")
    .select("nombre_cliente, nombre_pareja, email, cliente_id")
    .eq("id", contrato.cotizacion_id)
    .single();

  if (!cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  let rutCliente: string | undefined;
  if (cotizacion.cliente_id) {
    const { data: cliente } = await admin
      .from("clientes")
      .select("rut")
      .eq("id", cotizacion.cliente_id)
      .maybeSingle();
    rutCliente = cliente?.rut ?? undefined;
  }

  const nombreFirmante = `${cotizacion.nombre_cliente}${cotizacion.nombre_pareja ? ` & ${cotizacion.nombre_pareja}` : ""}`;

  const { error: firmaError } = await admin.from("firmas").insert({
    contrato_id: contrato.id,
    nombre_firmante: nombreFirmante,
    email_firmante: cotizacion.email,
    rut_firmante: rutCliente,
    metodo_verificacion: "otp_email",
    ip,
    user_agent: userAgent,
    hash_documento: contrato.hash_documento,
  });

  if (firmaError) {
    console.error("Error registrando la firma:", firmaError);
    return NextResponse.json({ error: "No se pudo registrar la firma" }, { status: 500 });
  }

  const { error: updateError } = await admin
    .from("contratos")
    .update({ estado: "firmado", firmado_en: new Date().toISOString() })
    .eq("id", contrato.id);

  if (updateError) {
    console.error("Error marcando el contrato como firmado:", updateError);
    return NextResponse.json({ error: "No se pudo completar la firma" }, { status: 500 });
  }

  try {
    await crearProyectoYOciDesdeContrato(admin, contrato.id);
  } catch (err) {
    console.error("Error en la automatización post-firma:", err);
    // El contrato ya quedó firmado — este error no debe hacer creer al
    // cliente que la firma falló, pero sí queda en logs para revisión.
  }

  await admin.from("actividades").insert({
    entidad_tipo: "contrato",
    entidad_id: contrato.id,
    tipo: "contrato_firmado",
    actor_tipo: "cliente",
    datos: { metodo_verificacion: "otp_email" },
    ip,
  });

  // Se agenda con after() para no sumarle al clic del cliente el tiempo de
  // renderizar el PDF + llamar a Resend. En este punto el estado ya quedó
  // guardado como "firmado", así que el PDF re-renderizado adentro trae el
  // sello "Firma verificada digitalmente" (ver PLAN-copia-pdf-firma-cliente.md §0.4).
  after(async () => {
    try {
      const pdf = await renderContratoPdfBuffer(admin, token);
      if (!pdf || !pdf.cotizacion.email) return;

      const contacto = await resolverContactoEjecutivo(admin, pdf.cotizacion.asignado_a);

      await enviarCopiaDocumentoPDF({
        to: pdf.cotizacion.email,
        subject: "Tu contrato firmado — Moiras Producciones",
        tituloEmail: "¡Firmaste tu contrato!",
        preheader: "Adjuntamos tu copia en PDF con el respaldo de tu firma.",
        mensajeIntro: `Hola <strong>${pdf.cotizacion.nombre_cliente}</strong>, confirmamos la firma electrónica de tu contrato. Nuestro equipo se pondrá en contacto para coordinar los siguientes pasos de tu evento.`,
        linkVerOnline: `${SITE_URL}/contrato/${token}`,
        contacto,
        buffer: pdf.buffer,
        filename: pdf.filename,
      });

      await admin.from("actividades").insert({
        entidad_tipo: "contrato",
        entidad_id: contrato.id,
        tipo: "contrato_copia_enviada",
        actor_tipo: "sistema",
        datos: { email: pdf.cotizacion.email },
      });
    } catch (err) {
      console.error("Error enviando copia de contrato firmado:", err);
    }
  });

  return NextResponse.json({ success: true });
}
