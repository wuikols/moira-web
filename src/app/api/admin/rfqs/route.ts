import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const rfqSchema = z.object({
  proyecto_id: z.string().uuid(),
  proveedor_id: z.string().uuid(),
  mensaje: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        oci_item_id: z.string().uuid(),
        descripcion: z.string().trim().min(1),
        cantidad: z.number().min(0),
      })
    )
    .min(1, "Selecciona al menos un ítem"),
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

  const { data: proyecto } = await admin
    .from("proyectos")
    .select("nombre, tipo_evento, fecha_evento")
    .eq("id", parsed.data.proyecto_id)
    .single();

  if (!proyecto) {
    return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });
  }

  const { data: rfq, error: rfqError } = await admin
    .from("rfqs")
    .insert({
      proyecto_id: parsed.data.proyecto_id,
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
      oci_item_id: item.oci_item_id,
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
    datos: { proveedor_id: parsed.data.proveedor_id, proyecto_id: parsed.data.proyecto_id },
  });

  if (proveedor.email) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
      const itemsHtml = parsed.data.items
        .map((item) => `<li>${item.descripcion} — cantidad: ${item.cantidad}</li>`)
        .join("");

      await resend.emails.send({
        from,
        to: proveedor.email,
        subject: `Solicitud de cotización — ${proyecto.nombre}`,
        html: `
          <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
            <h1 style="color:#DB2777">Moiras Producciones</h1>
            <p>Hola ${proveedor.nombre},</p>
            <p>Nos gustaría solicitar una cotización para el siguiente evento: <strong>${proyecto.tipo_evento}</strong>, el día <strong>${proyecto.fecha_evento}</strong>.</p>
            <p>Ítems a cotizar:</p>
            <ul>${itemsHtml}</ul>
            ${parsed.data.mensaje ? `<p style="background:#FDF2F8;padding:12px;border-radius:8px">${parsed.data.mensaje}</p>` : ""}
            <p>Quedamos atentos a tu respuesta con precios y disponibilidad.</p>
            <br><p>Saludos,<br><strong>Equipo Moiras Producciones</strong></p>
          </div>
        `,
      });
    } catch (err) {
      console.error("Error enviando correo de RFQ:", err);
    }
  }

  return NextResponse.json({ success: true, id: rfq.id });
}
