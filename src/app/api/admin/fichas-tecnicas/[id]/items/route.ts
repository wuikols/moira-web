import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

/**
 * Reemplaza la lista completa de ítems de la Ficha Técnica del Evento
 * (delete + insert atómico) — mismo patrón "arma la tabla completa en el
 * cliente, envía una vez" que ya usa ContratoForm.tsx con los hitos.
 * Bloqueada (409) una vez que items_congelados_en quedó fijado al generar
 * el contrato (decisión: al reabrir un contrato v2 se descongela, no acá).
 */
const itemsSchema = z
  .object({
    items: z
      .array(
        z.object({
          descripcion: z.string().trim().min(1),
          cantidad: z.number().positive(),
          precio_unitario: z.number().min(0),
        })
      )
      .min(1, "Agrega al menos un ítem"),
  })
  .strict();

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("ficha_tecnica", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = itemsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: ficha, error: fichaError } = await admin
    .from("fichas_tecnicas")
    .select("id, items_congelados_en")
    .eq("id", id)
    .single();

  if (fichaError || !ficha) {
    return NextResponse.json({ error: "Ficha Técnica del Evento no encontrada" }, { status: 404 });
  }

  if (ficha.items_congelados_en) {
    return NextResponse.json(
      { error: "Los ítems quedaron congelados al generar el contrato y ya no se pueden editar." },
      { status: 409 }
    );
  }

  const { error: deleteError } = await admin
    .from("ficha_tecnica_items")
    .delete()
    .eq("ficha_tecnica_id", id);

  if (deleteError) {
    console.error("Error reemplazando ítems de la ficha técnica:", deleteError);
    return NextResponse.json({ error: "No se pudieron guardar los ítems" }, { status: 500 });
  }

  const { error: insertError } = await admin.from("ficha_tecnica_items").insert(
    parsed.data.items.map((it, i) => ({
      ficha_tecnica_id: id,
      descripcion: it.descripcion,
      cantidad: it.cantidad,
      precio_unitario: it.precio_unitario,
      orden: i,
    }))
  );

  if (insertError) {
    console.error("Error guardando ítems de la ficha técnica:", insertError);
    return NextResponse.json({ error: "No se pudieron guardar los ítems" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "ficha_tecnica",
    entidad_id: id,
    tipo: "ficha_tecnica_items_actualizados",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cantidad_items: parsed.data.items.length },
  });

  return NextResponse.json({ success: true });
}
