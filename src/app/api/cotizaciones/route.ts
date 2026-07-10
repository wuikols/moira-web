import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { verificarTurnstile } from "@/lib/turnstile";
import { buildBaseEmail, getEmailDesignTokens } from "@/lib/email-templates";

// Subir esta versión si cambia el texto de la cláusula de consentimiento
// mostrada en el Paso 8 del cotizador (Ley 21.719).
const CONSENTIMIENTO_TEXTO_VERSION = "cotizador-v1";

const TELEFONO_CL_REGEX = /^\+56 \d{1,2} \d{4} \d{4}$/;
const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const cotizacionSchema = z.object({
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
  fecha_evento: z.string().min(1),
  hora_inicio: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  hora_termino: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  lugar_evento: z.string().min(1),
  region: z.string().min(1),
  nombre_cliente: z.string().min(1),
  nombre_pareja: z.string().optional(),
  email: z.string().email(),
  telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678"),
  num_invitados: z.number().int().positive(),
  servicios: z.array(z.string()).min(1),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
  consentimiento_aceptado: z.literal(true),
  turnstile_token: z.string().optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  // Honeypot: campo invisible que solo un bot llenaría. Si viene con
  // contenido, fingimos éxito sin procesar nada (no delatamos el filtro).
  const bodyRecord = body as Record<string, unknown>;
  if (typeof bodyRecord.sitio_web === "string" && bodyRecord.sitio_web.trim() !== "") {
    return NextResponse.json({ success: true, id: crypto.randomUUID() }, { status: 201 });
  }

  const parsed = cotizacionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { consentimiento_aceptado: _consentimiento, turnstile_token, ...data } = parsed.data;
  const admin = await createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (!(await verificarTurnstile(turnstile_token, ip))) {
    return NextResponse.json(
      { error: "No pudimos verificar que eres una persona. Intenta nuevamente." },
      { status: 400 }
    );
  }

  if (await excedeLimiteEnvios(admin, ip, ["lead_creado"])) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes enviadas. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  // Buscar o crear el cliente por email (deduplicación básica)
  const { data: clienteExistente, error: buscarClienteError } = await admin
    .from("clientes")
    .select("id")
    .ilike("email", data.email)
    .maybeSingle();

  if (buscarClienteError) {
    console.error("Error buscando cliente:", buscarClienteError);
    return NextResponse.json(
      { error: "No pudimos procesar tu solicitud. Intenta nuevamente." },
      { status: 500 }
    );
  }

  let clienteId = clienteExistente?.id as string | undefined;
  if (!clienteId) {
    const { data: nuevoCliente, error: clienteError } = await admin
      .from("clientes")
      .insert({
        tipo: "persona",
        nombre: data.nombre_cliente,
        nombre_pareja: data.nombre_pareja || null,
        email: data.email,
        telefono: data.telefono,
      })
      .select("id")
      .single();

    if (clienteError || !nuevoCliente) {
      console.error("Error creando cliente:", clienteError);
      return NextResponse.json(
        { error: "No pudimos procesar tu solicitud. Intenta nuevamente." },
        { status: 500 }
      );
    }
    clienteId = nuevoCliente.id;
  }

  // Insertar la cotización — si esto falla, la request falla (fail-hard).
  const { data: inserted, error } = await admin
    .from("cotizaciones")
    .insert({ ...data, cliente_id: clienteId, origen: "web_cotizador", estado: "nueva" })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error("Supabase error:", error);
    return NextResponse.json(
      { error: "No pudimos guardar tu solicitud. Intenta nuevamente en unos minutos." },
      { status: 500 }
    );
  }

  const cotizacionId = inserted.id as string;
  const userAgent = request.headers.get("user-agent");

  // Evidencia de consentimiento (Ley 21.719) — no bloquea la respuesta si falla,
  // pero sí queda registrado el intento en logs del servidor.
  const { error: consentimientoError } = await admin.from("consentimientos").insert({
    lead_id: cotizacionId,
    cliente_id: clienteId,
    tipo: "privacidad_cotizador",
    texto_version: CONSENTIMIENTO_TEXTO_VERSION,
    ip,
    user_agent: userAgent,
  });
  if (consentimientoError) {
    console.error("Error registrando consentimiento:", consentimientoError);
  }

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: cotizacionId,
    cliente_id: clienteId,
    tipo: "lead_creado",
    actor_tipo: "cliente",
    datos: { origen: "web_cotizador", tipo_evento: data.tipo_evento },
    ip,
  });

  // Enviar email al equipo y confirmación al cliente (best-effort: si falla,
  // la solicitud ya quedó guardada en el CRM, así que no se revierte nada).
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const equipo = process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl";

    await resend.emails.send({
      from,
      to: equipo,
      subject: `Nueva solicitud: ${data.tipo_evento} de ${data.nombre_cliente}`,
      html: await buildEmailEquipo(data, cotizacionId),
    });

    await resend.emails.send({
      from,
      to: data.email,
      subject: "Recibimos tu solicitud — Moiras Producciones",
      html: await buildEmailCliente(data),
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json(
    { success: true, id: cotizacionId },
    { status: 201 }
  );
}

async function buildEmailEquipo(data: Omit<z.infer<typeof cotizacionSchema>, "consentimiento_aceptado">, id: string) {
  const { primaryColor } = await getEmailDesignTokens();
  const contentHtml = `
    <h2 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px;">Nueva solicitud recibida</h2>
    <p style="margin: 0 0 16px;"><strong>ID del Lead:</strong> ${id}</p>
    <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse: collapse; margin-bottom: 24px;">
      <tr><td style="border-bottom: 1px solid #E5E7EB; width: 30%;"><strong>Cliente</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.nombre_cliente}${data.nombre_pareja ? ` & ${data.nombre_pareja}` : ""}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Email</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.email}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Teléfono</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.telefono}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Evento</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.tipo_evento}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Fecha</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.fecha_evento}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Horario</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.hora_inicio} – ${data.hora_termino}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Lugar</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.lugar_evento}, ${data.region}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Invitados</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.num_invitados}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Servicios</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.servicios.join(", ")}</td></tr>
      ${data.presupuesto_estimado ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Presupuesto</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.presupuesto_estimado}</td></tr>` : ""}
      ${data.descripcion ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Descripción</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.descripcion}</td></tr>` : ""}
      ${data.como_conocio ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Fuente</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.como_conocio}</td></tr>` : ""}
    </table>
    <p style="color:#6B7280; font-size:12px; margin: 0;">Revisa este lead en la sección de Cotizaciones del panel.</p>
  `;

  return buildBaseEmail({
    title: `Nueva solicitud: ${data.tipo_evento}`,
    contentHtml,
  });
}

async function buildEmailCliente(data: Omit<z.infer<typeof cotizacionSchema>, "consentimiento_aceptado">) {
  const { primaryColor } = await getEmailDesignTokens();
  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Hemos recibido tu solicitud!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>${data.nombre_cliente}</strong>,</p>
    <p style="margin: 0 0 16px;">Gracias por cotizar con nosotros. Hemos recibido tu solicitud para tu <strong>${data.tipo_evento}</strong> el día <strong>${data.fecha_evento}</strong> en ${data.lugar_evento}.</p>
    <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0;">Nuestro equipo ya está revisando los detalles y te enviaremos una cotización formal y personalizada <strong>dentro de las próximas 48 horas hábiles</strong>.</p>
    </div>
    <p style="margin: 0 0 24px;">Si tienes alguna pregunta urgente o necesitas agregar más información, puedes responder directamente a este correo o contactarnos por nuestro canal oficial de WhatsApp.</p>
    <p style="margin: 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  return buildBaseEmail({
    title: "Recibimos tu solicitud — Moiras Producciones",
    preheader: "Tu cotización ya está en nuestras manos.",
    contentHtml,
  });
}
