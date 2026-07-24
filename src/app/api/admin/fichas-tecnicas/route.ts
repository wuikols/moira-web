import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

/**
 * Crea (o retorna, si ya existe) la Ficha Técnica del Evento — Anexo A del
 * Contrato. Idempotente: un botón "Iniciar Ficha Técnica" en la UI puede
 * llamarse más de una vez sin duplicar filas (cotizacion_id es UNIQUE).
 *
 * Se puede crear ANTES de que exista una Propuesta aprobada — así el
 * vendedor arma los ítems a mano, pide cotización a proveedores con esos
 * ítems, y recién con esos costos arma la Propuesta para el cliente. Si en
 * cambio ya hay una Propuesta aprobada (flujo antiguo, o la ficha se crea
 * después), se siembra directamente con sus ítems, igual que antes.
 */
const crearSchema = z.object({ cotizacion_id: z.string().uuid() }).strict();

export async function POST(request: Request) {
  const permiso = await requirePermission("ficha_tecnica", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { cotizacion_id } = parsed.data;
  const admin = createAdminClient();

  const { data: existente } = await admin
    .from("fichas_tecnicas")
    .select("id")
    .eq("cotizacion_id", cotizacion_id)
    .maybeSingle();

  if (existente) {
    return NextResponse.json({ success: true, id: existente.id });
  }

  const { data: propuesta } = await admin
    .from("propuestas")
    .select("id, propuesta_items(descripcion, cantidad, precio_unitario, orden)")
    .eq("cotizacion_id", cotizacion_id)
    .eq("estado", "aprobada")
    .order("numero_version", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Sin propuesta aprobada todavía: se crea igual, sin ítems — el vendedor
  // los carga a mano para poder cotizar con proveedores antes de armar la
  // Propuesta. Si ya hay una aprobada, se siembra con sus ítems (comportamiento
  // de siempre).
  const { data: ficha, error: fichaError } = await admin
    .from("fichas_tecnicas")
    .insert({
      cotizacion_id,
      propuesta_id: propuesta?.id ?? null,
      creado_por: permiso.userId,
    })
    .select("id")
    .single();

  if (fichaError || !ficha) {
    console.error("Error creando ficha técnica del evento:", fichaError);
    return NextResponse.json({ error: "No se pudo crear la Ficha Técnica del Evento" }, { status: 500 });
  }

  const itemsPropuesta = (propuesta?.propuesta_items ?? []) as {
    descripcion: string;
    cantidad: number;
    precio_unitario: number;
    orden: number;
  }[];

  if (itemsPropuesta.length) {
    await admin.from("ficha_tecnica_items").insert(
      itemsPropuesta.map((it) => ({
        ficha_tecnica_id: ficha.id,
        descripcion: it.descripcion,
        cantidad: it.cantidad,
        precio_unitario: it.precio_unitario,
        orden: it.orden,
      }))
    );
  }

  await admin.from("actividades").insert({
    entidad_tipo: "ficha_tecnica",
    entidad_id: ficha.id,
    tipo: "ficha_tecnica_creada",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cotizacion_id, propuesta_id: propuesta?.id ?? null, items_sembrados: itemsPropuesta.length },
  });

  return NextResponse.json({ success: true, id: ficha.id }, { status: 201 });
}
