import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

const ocSchema = z.object({
  proyecto_id: z.string().uuid(),
  proveedor_id: z.string().uuid(),
  rfq_id: z.string().uuid().optional(),
  cronograma_acceso: z.string().trim().optional(),
  clausula_penalizacion: z.string().trim().min(1),
  items: z
    .array(
      z.object({
        descripcion: z.string().trim().min(1),
        cantidad: z.number().min(0),
        precio_unitario: z.number().min(0),
      })
    )
    .min(1, "Agrega al menos un ítem"),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("ordenes_compra", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear órdenes de compra" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = ocSchema.safeParse(body);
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

  const montoTotal = parsed.data.items.reduce(
    (acc, it) => acc + it.cantidad * it.precio_unitario,
    0
  );

  const { data: oc, error: ocError } = await admin
    .from("ordenes_compra")
    .insert({
      proyecto_id: parsed.data.proyecto_id,
      proveedor_id: parsed.data.proveedor_id,
      rfq_id: parsed.data.rfq_id,
      cronograma_acceso: parsed.data.cronograma_acceso,
      clausula_penalizacion: parsed.data.clausula_penalizacion,
      monto_total: montoTotal,
      estado: "enviada",
      enviada_en: new Date().toISOString(),
    })
    .select("id, token")
    .single();

  if (ocError || !oc) {
    console.error("Error creando orden de compra:", ocError);
    return NextResponse.json({ error: "No se pudo crear la orden de compra" }, { status: 500 });
  }

  const { error: itemsError } = await admin.from("oc_items").insert(
    parsed.data.items.map((item, i) => ({
      oc_id: oc.id,
      descripcion: item.descripcion,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      orden: i,
    }))
  );

  if (itemsError) {
    console.error("Error creando ítems de la orden de compra:", itemsError);
    return NextResponse.json({ error: "No se pudo guardar el detalle" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "orden_compra",
    entidad_id: oc.id,
    tipo: "orden_compra_enviada",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { proveedor_id: parsed.data.proveedor_id, monto_total: montoTotal },
  });

  if (proveedor.email) {
    const pdfLink = `${SITE_URL}/api/pdf/orden-compra/token/${oc.token}`;
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

      const { primaryColor, textColor } = await getEmailDesignTokens();
      const htmlBody = await buildBaseEmail({
        title: "Orden de compra — Moiras Producciones",
        contentHtml: `
          <p style="margin: 0 0 16px;">Hola <strong>${proveedor.nombre}</strong>,</p>
          <p style="margin: 0 0 24px;">Te enviamos la orden de compra confirmada para el servicio acordado. Puedes descargar el documento formal en PDF desde el siguiente enlace:</p>
          ${buildEmailButton("Ver orden de compra (PDF)", pdfLink, primaryColor, textColor)}
          <p style="margin: 24px 0 0;">Saludos,<br><strong>Equipo Moiras Producciones</strong></p>
        `,
      });

      await resend.emails.send({
        from,
        to: proveedor.email,
        subject: "Orden de compra — Moiras Producciones",
        html: htmlBody,
      });
    } catch (err) {
      console.error("Error enviando correo de orden de compra:", err);
    }
  }

  return NextResponse.json({ success: true, id: oc.id });
}
