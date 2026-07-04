import { NextResponse } from "next/server";
import { z } from "zod";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { formatCLP } from "@/lib/utils";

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
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear propuestas" },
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
    return NextResponse.json({ error: "No se pudo crear la propuesta" }, { status: 500 });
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
    return NextResponse.json({ error: "No se pudo guardar el detalle de la propuesta" }, { status: 500 });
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

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: `Tu propuesta para tu ${cotizacion.tipo_evento} — Moiras Producciones`,
      html: buildEmailPropuesta({
        nombreCliente: cotizacion.nombre_cliente,
        nombrePareja: cotizacion.nombre_pareja,
        montoTotal,
        mensajeCliente: mensaje_cliente,
        link,
      }),
    });
  } catch (err) {
    console.error("Resend error:", err);
  }

  return NextResponse.json({ success: true, id: propuesta.id, token: propuesta.token });
}

function buildEmailPropuesta({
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
  return `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
      <h1 style="color:#DB2777">Moiras Producciones</h1>
      <p>Hola <strong>${nombreCliente}${nombrePareja ? ` & ${nombrePareja}` : ""}</strong>,</p>
      <p>Ya tenemos lista tu propuesta. El total es <strong>${formatCLP(montoTotal)}</strong>.</p>
      ${mensajeCliente ? `<p style="background:#FDF2F8;padding:12px 16px;border-radius:8px">${mensajeCliente.replace(/\n/g, "<br>")}</p>` : ""}
      <p>Revisa el detalle completo y apruébala o recházala desde este link:</p>
      <p style="text-align:center;margin:32px 0">
        <a href="${link}" style="background:#DB2777;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold">Ver propuesta</a>
      </p>
      <p style="color:#888;font-size:13px">Esta propuesta tiene una vigencia de ${VIGENCIA_DIAS} días desde su envío.</p>
      <br>
      <p>Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
    </div>
  `;
}
