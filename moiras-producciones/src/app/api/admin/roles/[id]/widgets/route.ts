import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";
import { DASHBOARD_WIDGETS } from "@/config/dashboard-widgets";

const WIDGET_IDS = DASHBOARD_WIDGETS.map((w) => w.id) as [string, ...string[]];

const widgetsSchema = z.object({
  widgets: z.array(
    z.object({
      widget_id: z.enum(WIDGET_IDS),
      visible_default: z.boolean(),
    })
  ),
});

type Params = { params: Promise<{ id: string }> };

/**
 * Guarda qué widgets del Dashboard vienen habilitados por defecto para un
 * rol — mismo patrón delete+insert que /api/admin/roles/[id]/permisos.
 * orden_default se asigna según la posición en el registro (DASHBOARD_WIDGETS)
 * — el orden fino queda a criterio de cada usuario, no del admin acá.
 */
export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden editar esto" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = widgetsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: rolActual } = await admin.from("roles").select("id").eq("id", id).maybeSingle();
  if (!rolActual) {
    return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 });
  }

  const { error: deleteError } = await admin.from("rol_dashboard_widgets").delete().eq("rol_id", id);
  if (deleteError) {
    console.error("Error limpiando widgets del rol:", deleteError);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  if (parsed.data.widgets.length > 0) {
    const { error: insertError } = await admin.from("rol_dashboard_widgets").insert(
      parsed.data.widgets.map((w) => ({
        rol_id: id,
        widget_id: w.widget_id,
        visible_default: w.visible_default,
        orden_default: DASHBOARD_WIDGETS.findIndex((meta) => meta.id === w.widget_id),
      }))
    );
    if (insertError) {
      console.error("Error guardando widgets del rol:", insertError);
      return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
    }
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rol",
    entidad_id: id,
    tipo: "widgets_dashboard_actualizados",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { rol_id: id, total_widgets: parsed.data.widgets.length },
  });

  return NextResponse.json({ success: true });
}
