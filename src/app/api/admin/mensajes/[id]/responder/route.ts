import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const responderSchema = z.object({
  respuesta: z.string().trim().min(1, "Escribe una respuesta"),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("leads", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para responder mensajes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = responderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = await createAdminClient();
  const { data: mensaje, error: mensajeError } = await admin
    .from("mensajes_contacto")
    .select("id, nombre, email, mensaje")
    .eq("id", id)
    .single();

  if (mensajeError || !mensaje) {
    return NextResponse.json({ error: "Mensaje no encontrado" }, { status: 404 });
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

    await resend.emails.send({
      from,
      to: mensaje.email,
      subject: "Respuesta a tu mensaje — Moiras Producciones",
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h1 style="color:#FF6A00">Moiras Producciones</h1>
          <p>Hola <strong>${mensaje.nombre}</strong>,</p>
          <p>${parsed.data.respuesta.replace(/\n/g, "<br>")}</p>
          <hr style="border:none;border-top:1px solid #eee;margin:24px 0">
          <p style="color:#888;font-size:13px">Tu mensaje original:</p>
          <p style="color:#888;font-size:13px;font-style:italic">${mensaje.mensaje.replace(/\n/g, "<br>")}</p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Resend error:", err);
    return NextResponse.json({ error: "No se pudo enviar el correo" }, { status: 500 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  await admin
    .from("mensajes_contacto")
    .update({ estado: "respondido", respondido_en: new Date().toISOString(), respondido_por: user?.id ?? null })
    .eq("id", id);

  await admin.from("actividades").insert({
    entidad_tipo: "mensaje_contacto",
    entidad_id: id,
    tipo: "mensaje_respondido",
    actor_tipo: "usuario",
    actor_id: user?.id ?? null,
    datos: { respuesta: parsed.data.respuesta },
  });

  return NextResponse.json({ success: true });
}
