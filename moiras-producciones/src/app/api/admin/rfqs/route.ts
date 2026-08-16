import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { buildBaseEmail } from "@/lib/email-templates";

// Un pedido de cotización a proveedor cuelga de un Proyecto YA contratado
// (con seguimiento de bodega, oci_item_id) o de una Solicitud SIN contratar
// todavía (para cotizar antes de mandarle la propuesta al cliente, con
// ficha_tecnica_item_id) — exactamente uno de los dos, nunca ambos.
const rfqSchema = z
  .object({
    proyecto_id: z.string().uuid().optional(),
    cotizacion_id: z.string().uuid().optional(),
    proveedor_id: z.string().uuid(),
    mensaje: z.string().trim().optional(),
    items: z
      .array(
        z.object({
          oci_item_id: z.string().uuid().optional(),
          ficha_tecnica_item_id: z.string().uuid().optional(),
          descripcion: z.string().trim().min(1),
          cantidad: z.number().min(0),
        })
      )
      .min(1, "Selecciona al menos un ítem"),
  })
  .refine((v) => Boolean(v.proyecto_id) !== Boolean(v.cotizacion_id), {
    message: "Debe venir de un proyecto o de una solicitud, no de ambos",
  });

export async function POST(request: Request) {
  const permiso = await requirePermission("rfqs", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear RFQs" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = rfqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: proveedor } = await admin
    .from("proveedores")
    .select("nombre, email")
    .eq("id", parsed.data.proveedor_id)
    .single();

  if (!proveedor) {
    return NextResponse.json({ error: "Proveedor no encontrado" }, { status: 404 });
  }

  // Contexto: Proyecto ya contratado, o Solicitud todavía sin contratar —
  // ambos casos arman los mismos 3 datos (nombre, tipo de evento, fecha) para
  // el correo al proveedor, solo cambia de dónde salen.
  let contexto: { nombre: string; tipo_evento: string; fecha_evento: string } | null = null;

  if (parsed.data.proyecto_id) {
    const { data: proyecto } = await admin
      .from("proyectos")
      .select("nombre, tipo_evento, fecha_evento")
      .eq("id", parsed.data.proyecto_id)
      .single();
    if (!proyecto) {
      return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });
    }
    contexto = proyecto;
  } else {
    const { data: cotizacion } = await admin
      .from("cotizaciones")
      .select("nombre_cliente, tipo_evento, fecha_evento")
      .eq("id", parsed.data.cotizacion_id)
      .single();
    if (!cotizacion) {
      return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
    }
    contexto = {
      nombre: `Evento de ${cotizacion.nombre_cliente}`,
      tipo_evento: cotizacion.tipo_evento,
      fecha_evento: cotizacion.fecha_evento,
    };
  }

  const { data: rfq, error: rfqError } = await admin
    .from("rfqs")
    .insert({
      proyecto_id: parsed.data.proyecto_id ?? null,
      cotizacion_id: parsed.data.cotizacion_id ?? null,
      proveedor_id: parsed.data.proveedor_id,
      mensaje: parsed.data.mensaje,
      estado: "enviada",
      enviada_en: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (rfqError || !rfq) {
    console.error("Error creando RFQ:", rfqError);
    return NextResponse.json({ error: "No se pudo crear la solicitud" }, { status: 500 });
  }

  const { error: itemsError } = await admin.from("rfq_items").insert(
    parsed.data.items.map((item, i) => ({
      rfq_id: rfq.id,
      oci_item_id: item.oci_item_id ?? null,
      ficha_tecnica_item_id: item.ficha_tecnica_item_id ?? null,
      descripcion: item.descripcion,
      cantidad: item.cantidad,
      orden: i,
    }))
  );

  if (itemsError) {
    console.error("Error creando ítems de la RFQ:", itemsError);
    return NextResponse.json({ error: "No se pudo guardar el detalle" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rfq",
    entidad_id: rfq.id,
    tipo: "rfq_enviada",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: {
      proveedor_id: parsed.data.proveedor_id,
      proyecto_id: parsed.data.proyecto_id,
      cotizacion_id: parsed.data.cotizacion_id,
    },
  });

  if (proveedor.email) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
      const itemsHtml = parsed.data.items
        .map((item) => `<li>${item.descripcion} — cantidad: ${item.cantidad}</li>`)
        .join("");

      const htmlBody = await buildBaseEmail({
        title: `Solicitud de cotización — ${contexto.nombre}`,
        contentHtml: `
          <p style="margin: 0 0 16px;">Hola <strong>${proveedor.nombre}</strong>,</p>
          <p style="margin: 0 0 16px;">Nos gustaría solicitar una cotización para el evento <strong>${contexto.tipo_evento}</strong>, que se realizará el día <strong>${contexto.fecha_evento}</strong>.</p>
          <p style="margin: 0 0 8px; font-weight: 600;">Ítems a cotizar:</p>
          <ul style="margin: 0 0 24px; padding-left: 20px;">
            ${itemsHtml}
          </ul>
          ${parsed.data.mensaje ? `<div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-bottom: 24px;"><p style="margin: 0; font-style: italic;">${parsed.data.mensaje}</p></div>` : ""}
          <p style="margin: 0 0 24px;">Quedamos atentos a tu pronta respuesta con precios y disponibilidad.</p>
          <p style="margin: 0;">Saludos,<br><strong>Equipo Moiras Producciones</strong></p>
        `,
      });

      await resend.emails.send({
        from,
        to: proveedor.email,
        subject: `Solicitud de cotización — ${contexto.nombre}`,
        html: htmlBody,
      });
    } catch (err) {
      console.error("Error enviando correo de RFQ:", err);
    }
  }

  return NextResponse.json({ success: true, id: rfq.id });
}
