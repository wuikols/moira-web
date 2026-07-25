import type { SupabaseClient } from "@supabase/supabase-js";
import { DASHBOARD_WIDGETS, type DashboardWidgetId } from "@/config/dashboard-widgets";

export interface WidgetResuelto {
  id: DashboardWidgetId;
  orden: number;
  visible: boolean;
  /** Posición/tamaño personalizados del usuario — null si nunca los tocó (se autoacomoda). */
  x: number | null;
  y: number | null;
  w: number | null;
  h: number | null;
}

/**
 * Resuelve qué widgets ve un usuario y en qué orden, en 3 capas:
 * 1. Permiso sobre el recurso del widget (has_permission) — sin esto, el
 *    widget NUNCA se muestra, sin importar las otras dos capas.
 * 2. Default del rol (rol_dashboard_widgets) — lo cura el admin en Widgets
 *    por Rol, sirve de punto de partida para todos los usuarios de ese rol.
 * 3. Ajuste personal (usuario_dashboard_widgets) — si el usuario lo tocó,
 *    gana sobre el default del rol.
 * Si ninguna de las dos últimas capas opinó sobre un widget permitido, se
 * muestra (fallback visible=true) en el orden en que aparece en el registro.
 */
export async function resolverWidgetsVisibles(
  supabase: SupabaseClient,
  usuarioId: string,
  rolId: string | null
): Promise<WidgetResuelto[]> {
  const recursosUnicos = Array.from(new Set(DASHBOARD_WIDGETS.map((w) => w.recurso)));

  const [permisosResueltos, rolDefaultsRes, usuarioOverridesRes] = await Promise.all([
    Promise.all(
      recursosUnicos.map(async (recurso) => {
        const { data } = await supabase.rpc("has_permission", { p_recurso: recurso, p_accion: "read" });
        return [recurso, !!data] as const;
      })
    ),
    rolId
      ? supabase
          .from("rol_dashboard_widgets")
          .select("widget_id, visible_default, orden_default")
          .eq("rol_id", rolId)
      : Promise.resolve({ data: [] as { widget_id: string; visible_default: boolean; orden_default: number }[] }),
    supabase
      .from("usuario_dashboard_widgets")
      .select("widget_id, visible, orden, pos_x, pos_y, ancho, alto")
      .eq("usuario_id", usuarioId),
  ]);

  const mapaPermisos = new Map(permisosResueltos);
  const mapaRol = new Map((rolDefaultsRes.data ?? []).map((r) => [r.widget_id, r]));
  const mapaUsuario = new Map((usuarioOverridesRes.data ?? []).map((u) => [u.widget_id, u]));

  // Se resuelven TODOS los widgets permitidos (incluso los que el usuario
  // ocultó) — el Dashboard igual los renderiza en el servidor y el grid del
  // cliente decide qué mostrar, así "mostrar de nuevo" un widget oculto no
  // necesita otra vuelta al servidor para tener su contenido listo.
  const resueltos: WidgetResuelto[] = [];

  DASHBOARD_WIDGETS.forEach((widget, index) => {
    if (!mapaPermisos.get(widget.recurso)) return;

    const override = mapaUsuario.get(widget.id);
    const rolDefault = mapaRol.get(widget.id);

    const visible = override?.visible ?? rolDefault?.visible_default ?? true;
    const orden = override?.orden ?? rolDefault?.orden_default ?? index;
    resueltos.push({
      id: widget.id as DashboardWidgetId,
      orden,
      visible,
      x: override?.pos_x ?? null,
      y: override?.pos_y ?? null,
      w: override?.ancho ?? null,
      h: override?.alto ?? null,
    });
  });

  return resueltos.sort((a, b) => a.orden - b.orden);
}
