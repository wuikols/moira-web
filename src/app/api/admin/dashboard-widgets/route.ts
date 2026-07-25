import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/**
 * Guarda el ajuste personal de widgets del Dashboard (orden y/o visibilidad)
 * del usuario logueado — nunca de otro (RLS en usuario_dashboard_widgets ya
 * lo exige, esto solo evita una vuelta redundante si igual se mandara otro
 * usuario_id). Upsert fila por fila: cada cambio puede traer orden, visible,
 * o ambos — lo que no venga, se conserva del valor ya guardado.
 */
const cambioSchema = z.object({
  widget_id: z.string().min(1),
  visible: z.boolean().optional(),
  orden: z.number().int().optional(),
  x: z.number().int().min(0).optional(),
  y: z.number().int().min(0).optional(),
  w: z.number().int().min(1).optional(),
  h: z.number().int().min(1).optional(),
});
const bodySchema = z.object({ cambios: z.array(cambioSchema).min(1) });

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const { data: existentes } = await supabase
    .from("usuario_dashboard_widgets")
    .select("widget_id, visible, orden, pos_x, pos_y, ancho, alto")
    .eq("usuario_id", user.id)
    .in(
      "widget_id",
      parsed.data.cambios.map((c) => c.widget_id)
    );

  const mapaExistentes = new Map((existentes ?? []).map((e) => [e.widget_id, e]));

  const filas = parsed.data.cambios.map((cambio) => {
    const previo = mapaExistentes.get(cambio.widget_id);
    return {
      usuario_id: user.id,
      widget_id: cambio.widget_id,
      visible: cambio.visible ?? previo?.visible ?? true,
      orden: cambio.orden ?? previo?.orden ?? 0,
      pos_x: cambio.x ?? previo?.pos_x ?? null,
      pos_y: cambio.y ?? previo?.pos_y ?? null,
      ancho: cambio.w ?? previo?.ancho ?? null,
      alto: cambio.h ?? previo?.alto ?? null,
      updated_at: new Date().toISOString(),
    };
  });

  const { error } = await supabase
    .from("usuario_dashboard_widgets")
    .upsert(filas, { onConflict: "usuario_id,widget_id" });

  if (error) {
    console.error("Error guardando widgets del dashboard:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
