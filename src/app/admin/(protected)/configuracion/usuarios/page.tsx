import { createClient } from "@/lib/supabase/server";
import UsuariosManager from "@/components/admin/UsuariosManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import type { Rol, UsuarioCrmConRol } from "@/types";

export default async function UsuariosPage() {
  const supabase = await createClient();

  const { data: tienePermiso } = await supabase.rpc("has_permission", {
    p_recurso: "usuarios",
    p_accion: "read",
  });

  if (!tienePermiso) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">Usuarios</h1>
        <p className="text-muted-foreground">
          No tienes permiso para ver esta sección. Pídele a un administrador
          que te otorgue acceso a &quot;Usuarios&quot;.
        </p>
      </div>
    );
  }

  const [{ data: usuarios }, { data: roles }, esAdmin] = await Promise.all([
    supabase
      .from("usuarios_crm")
      .select("id, username, nombre_completo, email, telefono_whatsapp, cargo, area, direccion, comuna, celular, rut, rol_id, activo, debe_cambiar_password, created_at, rol:roles(id, nombre, es_admin, descripcion)")
      .order("created_at", { ascending: true }),
    supabase.from("roles").select("id, nombre, es_admin, descripcion").order("nombre"),
    esUsuarioAdmin(),
  ]);

  return (
    <ConfiguracionLayout activa="usuarios" esAdmin={esAdmin}>
      <div className="w-full">
        <UsuariosManager
          usuariosIniciales={(usuarios ?? []) as unknown as UsuarioCrmConRol[]}
          roles={(roles ?? []) as Rol[]}
        />
      </div>
    </ConfiguracionLayout>
  );
}
