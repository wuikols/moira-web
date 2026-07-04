import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { Resend } from "resend";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { verificarTurnstile } from "@/lib/turnstile";

// Subir esta versión si cambia el texto de la cláusula de consentimiento
// mostrada en el Paso 8 del cotizador (Ley 21.719).
const CONSENTIMIENTO_TEXTO_VERSION = "cotizador-v1";

const TELEFONO_CL_REGEX = /^\+56 \d{1,2} \d{4} \d{4}$/;

const cotizacionSchema = z.object({
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
  fecha_evento: z.string().min(1),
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
      subject: `Nueva cotización: ${data.tipo_evento} de ${data.nombre_cliente}`,
      html: buildEmailEquipo(data, cotizacionId),
    });

    await resend.emails.send({
      from,
      to: data.email,
      subject: "Recibimos tu solicitud, Moiras Producciones",
      html: buildEmailCliente(data),
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json(
    { success: true, id: cotizacionId },
    { status: 201 }
  );
}

function buildEmailEquipo(data: Omit<z.infer<typeof cotizacionSchema>, "consentimiento_aceptado">, id: string) {
  return `
    <h2>Nueva cotización recibida</h2>
    <p><strong>ID:</strong> ${id}</p>
    <table cellpadding="6" style="border-collapse:collapse">
      <tr><td><strong>Cliente</strong></td><td>${data.nombre_cliente}${data.nombre_pareja ? ` & ${data.nombre_pareja}` : ""}</td></tr>
      <tr><td><strong>Email</strong></td><td>${data.email}</td></tr>
      <tr><td><strong>Teléfono</strong></td><td>${data.telefono}</td></tr>
      <tr><td><strong>Evento</strong></td><td>${data.tipo_evento}</td></tr>
      <tr><td><strong>Fecha</strong></td><td>${data.fecha_evento}</td></tr>
      <tr><td><strong>Lugar</strong></td><td>${data.lugar_evento}, ${data.region}</td></tr>
      <tr><td><strong>Invitados</strong></td><td>${data.num_invitados}</td></tr>
      <tr><td><strong>Servicios</strong></td><td>${data.servicios.join(", ")}</td></tr>
      ${data.presupuesto_estimado ? `<tr><td><strong>Presupuesto</strong></td><td>${data.presupuesto_estimado}</td></tr>` : ""}
      ${data.descripcion ? `<tr><td><strong>Descripción</strong></td><td>${data.descripcion}</td></tr>` : ""}
      ${data.como_conocio ? `<tr><td><strong>Fuente</strong></td><td>${data.como_conocio}</td></tr>` : ""}
    </table>
  `;
}

function buildEmailCliente(data: Omit<z.infer<typeof cotizacionSchema>, "consentimiento_aceptado">) {
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#DB2777">Moiras Producciones</h1>
      <p>Hola <strong>${data.nombre_cliente}</strong>,</p>
      <p>Hemos recibido tu solicitud de cotización para tu <strong>${data.tipo_evento}</strong> el <strong>${data.fecha_evento}</strong> en ${data.lugar_evento}.</p>
      <p>Nuestro equipo la revisará y te enviará una propuesta personalizada en <strong>menos de 24 horas</strong>.</p>
      <p>Si tienes alguna pregunta urgente, escríbenos por WhatsApp.</p>
      <br>
      <p>Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
    </div>
  `;
}
