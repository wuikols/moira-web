import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { buildBaseEmail } from "@/lib/email-templates";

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

    const htmlBody = await buildBaseEmail({
      title: "Respuesta a tu mensaje — Moiras Producciones",
      contentHtml: `
        <p style="margin: 0 0 16px;">Hola <strong>${mensaje.nombre}</strong>,</p>
        <p style="margin: 0 0 24px;">${parsed.data.respuesta.replace(/\n/g, "<br>")}</p>
        <hr style="border:none;border-top:1px solid #E5E7EB;margin:24px 0">
        <p style="color:#6B7280;font-size:13px;margin:0 0 8px;">Tu mensaje original:</p>
        <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; padding: 16px; border-radius: 4px;">
          <p style="color:#6B7280;font-size:13px;font-style:italic;margin:0;">${mensaje.mensaje.replace(/\n/g, "<br>")}</p>
        </div>
      `,
    });

    await resend.emails.send({
      from,
      to: mensaje.email,
      subject: "Respuesta a tu mensaje — Moiras Producciones",
      html: htmlBody,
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
