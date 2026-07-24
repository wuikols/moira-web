import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { verificarTurnstile } from "@/lib/turnstile";
import { TELEFONO_CL_REGEX, HORA_REGEX } from "@/lib/validaciones/cotizacion";
import { resolverOCrearCliente } from "@/lib/clientes/resolverOCrear";
import { notificarLeadNuevoPorWhatsapp } from "@/lib/whatsapp/notificacionLead";
import { enviarEmailsSolicitudNueva } from "@/lib/email/notificar-solicitud-nueva";

// Subir esta versión si cambia el texto de la cláusula de consentimiento
// mostrada en el Paso 8 del cotizador (Ley 21.719).
const CONSENTIMIENTO_TEXTO_VERSION = "cotizador-v1";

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

  let clienteId: string;
  try {
    clienteId = await resolverOCrearCliente(admin, {
      nombre_cliente: data.nombre_cliente,
      nombre_pareja: data.nombre_pareja,
      email: data.email,
      telefono: data.telefono,
    });
  } catch (err) {
    console.error("Error resolviendo cliente:", err);
    return NextResponse.json(
      { error: "No pudimos procesar tu solicitud. Intenta nuevamente." },
      { status: 500 }
    );
  }

  // Insertar la cotización — si esto falla, la request falla (fail-hard).
  const { data: inserted, error } = await admin
    .from("cotizaciones")
    .insert({ ...data, cliente_id: clienteId, origen: "web_cotizador", estado: "nueva" })
    .select("id, folio")
    .single();

  if (error || !inserted) {
    console.error("Supabase error:", error);
    return NextResponse.json(
      { error: "No pudimos guardar tu solicitud. Intenta nuevamente en unos minutos." },
      { status: 500 }
    );
  }

  const cotizacionId = inserted.id as string;
  const folio = inserted.folio as number;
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
  await enviarEmailsSolicitudNueva(data, cotizacionId, folio);

  // Notificar al equipo por WhatsApp (best-effort, independiente del email:
  // un fallo acá nunca debe afectar la respuesta del cotizador).
  try {
    await notificarLeadNuevoPorWhatsapp(admin, {
      nombre_cliente: data.nombre_cliente,
      tipo_evento: data.tipo_evento,
      fecha_evento: data.fecha_evento,
      telefono: data.telefono,
    });
  } catch (err) {
    console.error("Error notificando lead nuevo por WhatsApp:", err);
  }

  return NextResponse.json(
    { success: true, id: cotizacionId, folio },
    { status: 201 }
  );
}
