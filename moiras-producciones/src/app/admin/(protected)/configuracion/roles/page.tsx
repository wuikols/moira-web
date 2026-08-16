import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import RolesManager from "@/components/admin/RolesManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import type { Rol, RolPermiso } from "@/types";

export const metadata: Metadata = { title: "Roles y permisos | Admin" };
export const revalidate = 0;

export default async function RolesPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: perfil } = user
    ? await supabase
        .from("usuarios_crm")
        .select("rol:roles(es_admin)")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const esAdmin = !!(perfil?.rol as { es_admin?: boolean } | null)?.es_admin;

  if (!esAdmin) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">Roles y permisos</h1>
        <p className="text-muted-foreground">
          Solo administradores pueden ver esta sección.
        </p>
      </div>
    );
  }

  const [{ data: roles }, { data: permisos }] = await Promise.all([
    supabase
      .from("roles")
      .select("id, nombre, es_admin, descripcion, usuarios_crm(count)")
      .order("nombre"),
    supabase.from("rol_permisos").select("id, rol_id, recurso, accion"),
  ]);

  return (
    <ConfiguracionLayout activa="roles" esAdmin={esAdmin}>
      <div className="w-full">
        <RolesManager
          rolesIniciales={
            (roles ?? []).map((r) => ({
              ...r,
              cantidad_usuarios: (r.usuarios_crm as unknown as { count: number }[])?.[0]?.count ?? 0,
            })) as unknown as (Rol & { cantidad_usuarios: number })[]
          }
          permisosIniciales={(permisos ?? []) as RolPermiso[]}
        />
      </div>
    </ConfiguracionLayout>
  );
}
