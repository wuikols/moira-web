import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import WidgetsPorRolManager from "@/components/admin/WidgetsPorRolManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import type { Rol } from "@/types";

export const metadata: Metadata = { title: "Widgets del Dashboard | Admin" };
export const revalidate = 0;

export default async function WidgetsPorRolPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: perfil } = user
    ? await supabase.from("usuarios_crm").select("rol:roles(es_admin)").eq("id", user.id).maybeSingle()
    : { data: null };

  const esAdmin = !!(perfil?.rol as { es_admin?: boolean } | null)?.es_admin;

  if (!esAdmin) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">Widgets del Dashboard</h1>
        <p className="text-muted-foreground">Solo administradores pueden ver esta sección.</p>
      </div>
    );
  }

  const [{ data: roles }, { data: widgetsPorRol }] = await Promise.all([
    supabase.from("roles").select("id, nombre, es_admin, descripcion").order("nombre"),
    supabase.from("rol_dashboard_widgets").select("id, rol_id, widget_id, visible_default, orden_default"),
  ]);

  return (
    <ConfiguracionLayout activa="widgets" esAdmin={esAdmin}>
      <div className="w-full">
        <WidgetsPorRolManager
          roles={(roles ?? []) as Rol[]}
          widgetsPorRolIniciales={widgetsPorRol ?? []}
        />
      </div>
    </ConfiguracionLayout>
  );
}
