import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { verificarTurnstile } from "@/lib/turnstile";

const TELEFONO_CL_REGEX = /^\+56 \d{1,2} \d{4} \d{4}$/;

const contactoSchema = z.object({
  nombre: z.string().min(1),
  email: z.string().email(),
  telefono: z
    .string()
    .optional()
    .refine((v) => !v || TELEFONO_CL_REGEX.test(v), {
      message: "Formato de teléfono inválido, usa +56 9 1234 5678",
    }),
  mensaje: z.string().min(10),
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
    return NextResponse.json({ success: true });
  }

  const parsed = contactoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { nombre, email, telefono, mensaje, turnstile_token } = parsed.data;
  const admin = await createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (!(await verificarTurnstile(turnstile_token, ip))) {
    return NextResponse.json(
      { error: "No pudimos verificar que eres una persona. Intenta nuevamente." },
      { status: 400 }
    );
  }

  if (await excedeLimiteEnvios(admin, ip, ["mensaje_recibido"])) {
    return NextResponse.json(
      { error: "Demasiados mensajes enviados. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  // Buscar o crear el cliente por email (mismo patrón que /api/cotizaciones)
  const { data: clienteExistente } = await admin
    .from("clientes")
    .select("id")
    .ilike("email", email)
    .maybeSingle();

  let clienteId = clienteExistente?.id as string | undefined;
  if (!clienteId) {
    const { data: nuevoCliente, error: clienteError } = await admin
      .from("clientes")
      .insert({ tipo: "persona", nombre, email, telefono: telefono || null })
      .select("id")
      .single();

    if (clienteError || !nuevoCliente) {
      console.error("Error creando cliente (contacto):", clienteError);
      return NextResponse.json(
        { error: "No pudimos enviar tu mensaje. Intenta nuevamente." },
        { status: 500 }
      );
    }
    clienteId = nuevoCliente.id;
  }

  const { data: mensajeGuardado, error: mensajeError } = await admin
    .from("mensajes_contacto")
    .insert({ cliente_id: clienteId, nombre, email, telefono: telefono || null, mensaje })
    .select("id")
    .single();

  if (mensajeError || !mensajeGuardado) {
    console.error("Error guardando mensaje de contacto:", mensajeError);
    return NextResponse.json(
      { error: "No pudimos enviar tu mensaje. Intenta nuevamente." },
      { status: 500 }
    );
  }

  await admin.from("actividades").insert({
    entidad_tipo: "mensaje_contacto",
    entidad_id: mensajeGuardado.id,
    cliente_id: clienteId,
    tipo: "mensaje_recibido",
    actor_tipo: "cliente",
    datos: { origen: "web_contacto" },
    ip,
  });

  // Notificación al equipo (best-effort — el mensaje ya quedó guardado en el CRM)
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const equipo = process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl";

    await resend.emails.send({
      from,
      to: equipo,
      subject: `Mensaje de contacto de ${nombre}`,
      html: `
        <h2>Nuevo mensaje de contacto</h2>
        <p><strong>Nombre:</strong> ${nombre}</p>
        <p><strong>Email:</strong> ${email}</p>
        ${telefono ? `<p><strong>Teléfono:</strong> ${telefono}</p>` : ""}
        <p><strong>Mensaje:</strong></p>
        <p>${mensaje.replace(/\n/g, "<br>")}</p>
        <p style="color:#888;font-size:12px">Responde desde el panel de administración para que la respuesta quede registrada en el CRM.</p>
      `,
      replyTo: email,
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json({ success: true });
}
