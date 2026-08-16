import { createClient } from "@/lib/supabase/server";
import SaludoDashboard from "@/components/admin/dashboard/SaludoDashboard";
import VisitantesEnVivo from "@/components/admin/VisitantesEnVivo";
import DashboardWidgetsGrid, { type WidgetParaGrid } from "@/components/admin/dashboard/DashboardWidgetsGrid";
import { resolverWidgetsVisibles } from "@/lib/dashboard/resolverWidgets";
import { metaWidget } from "@/config/dashboard-widgets";
import { COMPONENTES_WIDGETS } from "@/components/admin/dashboard/widgets";

export const metadata = { title: "Dashboard | Admin" };
export const revalidate = 0;

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: perfil } = user
    ? await supabase.from("usuarios_crm").select("nombre_completo, rol_id").eq("id", user.id).maybeSingle()
    : { data: null };

  const widgetsResueltos = user
    ? await resolverWidgetsVisibles(supabase, user.id, perfil?.rol_id ?? null)
    : [];

  const widgetsParaGrid: WidgetParaGrid[] = widgetsResueltos.map((w) => {
    const meta = metaWidget(w.id)!;
    const Componente = COMPONENTES_WIDGETS[w.id];
    return {
      id: w.id,
      titulo: meta.titulo,
      visible: w.visible,
      node: <Componente />,
      w: meta.w,
      h: meta.h,
      minW: meta.minW,
      minH: meta.minH,
      x: w.x,
      y: w.y,
      wGuardado: w.w,
      hGuardado: w.h,
    };
  });

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <SaludoDashboard nombre={perfil?.nombre_completo || "de nuevo"} />
        <div className="w-full sm:w-auto">
          <VisitantesEnVivo />
        </div>
      </div>

      {widgetsParaGrid.length === 0 ? (
        <p className="text-sm text-muted-foreground py-16 text-center">
          No tienes widgets habilitados para tu rol todavía.
        </p>
      ) : (
        <DashboardWidgetsGrid widgetsIniciales={widgetsParaGrid} />
      )}
    </div>
  );
}
