import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";

const contactoSchema = z.object({
  nombre: z.string().min(1),
  email: z.string().email(),
  telefono: z.string().optional(),
  mensaje: z.string().min(10),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = contactoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { nombre, email, telefono, mensaje } = parsed.data;
  const admin = await createAdminClient();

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
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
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
