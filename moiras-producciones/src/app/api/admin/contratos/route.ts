import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";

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
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  if (propuesta.estado !== "aprobada") {
    return NextResponse.json(
      { error: "Solo se puede generar un contrato desde una cotización aprobada" },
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

  const { data: fichaTecnica } = await admin
    .from("fichas_tecnicas")
    .select("id, items_congelados_en, ficha_tecnica_items(id)")
    .eq("cotizacion_id", propuesta.cotizacion_id)
    .maybeSingle();

  if (!fichaTecnica || !fichaTecnica.ficha_tecnica_items?.length) {
    return NextResponse.json(
      { error: "Completa la Ficha Técnica del Evento (pestaña 'Ficha Técnica') antes de generar el contrato." },
      { status: 409 }
    );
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
      ficha_tecnica_id: fichaTecnica.id,
    })
    .select("id, token")
    .single();

  if (contratoError || !contrato) {
    console.error("Error creando contrato:", contratoError);
    return NextResponse.json({ error: "No se pudo crear el contrato" }, { status: 500 });
  }

  // Congela los ítems del Anexo A al momento de generar el contrato, para
  // que coincidan exactamente con lo que el cliente va a firmar.
  await admin
    .from("fichas_tecnicas")
    .update({ contrato_id: contrato.id, items_congelados_en: new Date().toISOString() })
    .eq("id", fichaTecnica.id);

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

    const htmlBody = await buildEmailContrato({
      nombreCliente: cotizacion.nombre_cliente,
      nombrePareja: cotizacion.nombre_pareja,
      mensajeCliente: mensaje_cliente,
      link,
    });

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: `Tu contrato para tu ${cotizacion.tipo_evento} — Moiras Producciones`,
      html: htmlBody,
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json({ success: true, id: contrato.id, token: contrato.token });
}

async function buildEmailContrato({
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
  const { primaryColor, textColor } = await getEmailDesignTokens();

  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Tu contrato está listo!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>${nombreCliente}${nombrePareja ? ` & ${nombrePareja}` : ""}</strong>,</p>
    <p style="margin: 0 0 24px;">Ya hemos generado tu contrato de servicios. Puedes revisarlo con calma y firmarlo electrónicamente de manera 100% segura desde el siguiente enlace.</p>
    ${mensajeCliente ? `<div style="background-color: #FDF2F8; border-left: 4px solid ${primaryColor}; padding: 16px; border-radius: 4px; margin-bottom: 24px;"><p style="margin: 0; font-style: italic;">${mensajeCliente.replace(/\n/g, "<br>")}</p></div>` : ""}
    ${buildEmailButton("Ver y firmar contrato", link, primaryColor, textColor)}
    <p style="margin: 0 0 24px; color: #6B7280; font-size: 14px;">Para firmar, te pediremos tu RUT y un código de verificación que llegará a este mismo correo electrónico para validar tu identidad.</p>
    <p style="margin: 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  return buildBaseEmail({
    title: "Tu contrato de servicios — Moiras Producciones",
    preheader: "Revisa y firma tu contrato electrónicamente.",
    contentHtml,
  });
}
