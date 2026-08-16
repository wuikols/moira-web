import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { formatCLP } from "@/lib/utils";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";

const VIGENCIA_DIAS = 15;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const propuestaSchema = z.object({
  cotizacion_id: z.string().uuid(),
  items: z
    .array(
      z.object({
        descripcion: z.string().trim().min(1),
        cantidad: z.number().positive(),
        precio_unitario: z.number().min(0),
      })
    )
    .min(1, "Agrega al menos un ítem"),
  mensaje_cliente: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("propuestas", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear cotizaciones" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = propuestaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { cotizacion_id, items, mensaje_cliente } = parsed.data;
  const admin = createAdminClient();

  const { data: cotizacion, error: cotizacionError } = await admin
    .from("cotizaciones")
    .select("id, nombre_cliente, nombre_pareja, email, tipo_evento")
    .eq("id", cotizacion_id)
    .single();

  if (cotizacionError || !cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  const { data: ultimaVersion } = await admin
    .from("propuestas")
    .select("numero_version")
    .eq("cotizacion_id", cotizacion_id)
    .order("numero_version", { ascending: false })
    .limit(1)
    .maybeSingle();

  const numeroVersion = (ultimaVersion?.numero_version ?? 0) + 1;
  const montoTotal = items.reduce((acc, it) => acc + it.cantidad * it.precio_unitario, 0);

  const { data: propuesta, error: propuestaError } = await admin
    .from("propuestas")
    .insert({
      cotizacion_id,
      numero_version: numeroVersion,
      estado: "enviada",
      monto_total: montoTotal,
      mensaje_cliente: mensaje_cliente || null,
      enviada_en: new Date().toISOString(),
      creada_por: permiso.userId,
    })
    .select("id, token")
    .single();

  if (propuestaError || !propuesta) {
    console.error("Error creando propuesta:", propuestaError);
    return NextResponse.json({ error: "No se pudo crear la cotización" }, { status: 500 });
  }

  const { error: itemsError } = await admin.from("propuesta_items").insert(
    items.map((it, i) => ({
      propuesta_id: propuesta.id,
      descripcion: it.descripcion,
      cantidad: it.cantidad,
      precio_unitario: it.precio_unitario,
      orden: i,
    }))
  );

  if (itemsError) {
    console.error("Error guardando ítems de propuesta:", itemsError);
    return NextResponse.json({ error: "No se pudo guardar el detalle de la cotización" }, { status: 500 });
  }

  await admin.from("cotizaciones").update({ estado: "cotizacion_enviada" }).eq("id", cotizacion_id);

  await admin.from("actividades").insert({
    entidad_tipo: "propuesta",
    entidad_id: propuesta.id,
    tipo: "propuesta_enviada",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cotizacion_id, numero_version: numeroVersion, monto_total: montoTotal },
  });

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const link = `${SITE_URL}/propuesta/${propuesta.token}`;

    const htmlBody = await buildEmailPropuesta({
      nombreCliente: cotizacion.nombre_cliente,
      nombrePareja: cotizacion.nombre_pareja,
      montoTotal,
      mensajeCliente: mensaje_cliente,
      link,
    });

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: `Tu cotización para tu ${cotizacion.tipo_evento} — Moiras Producciones`,
      html: htmlBody,
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json({ success: true, id: propuesta.id, token: propuesta.token });
}

async function buildEmailPropuesta({
  nombreCliente,
  nombrePareja,
  montoTotal,
  mensajeCliente,
  link,
}: {
  nombreCliente: string;
  nombrePareja?: string | null;
  montoTotal: number;
  mensajeCliente?: string;
  link: string;
}) {
  const { primaryColor, textColor } = await getEmailDesignTokens();
  
  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Ya tenemos tu cotización!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>${nombreCliente}${nombrePareja ? ` & ${nombrePareja}` : ""}</strong>,</p>
    <p style="margin: 0 0 24px;">Hemos preparado con mucho cariño el detalle de tu cotización. El total estimado es de <strong>${formatCLP(montoTotal)}</strong>.</p>
    ${mensajeCliente ? `<div style="background-color: #FDF2F8; border-left: 4px solid ${primaryColor}; padding: 16px; border-radius: 4px; margin-bottom: 24px;"><p style="margin: 0; font-style: italic;">${mensajeCliente.replace(/\n/g, "<br>")}</p></div>` : ""}
    <p style="margin: 0 0 16px;">Puedes revisar el detalle completo, incluyendo todos los servicios, y aprobarla o rechazarla directamente desde el siguiente enlace:</p>
    ${buildEmailButton("Ver cotización completa", link, primaryColor, textColor)}
    <p style="margin: 0 0 24px; color: #6B7280; font-size: 14px;">Esta cotización tiene una vigencia de ${VIGENCIA_DIAS} días desde su envío.</p>
    <p style="margin: 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  return buildBaseEmail({
    title: "Tu cotización — Moiras Producciones",
    preheader: "Revisa el detalle y presupuesto para tu evento.",
    contentHtml,
  });
}
