import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: perfil } = await supabase
    .from("usuarios_crm")
    .select("activo, nombre_completo, email, avatar_url, rol:roles(nombre, es_admin)")
    .eq("id", user.id)
    .maybeSingle();

  if (!perfil?.activo) {
    redirect("/admin/login");
  }

  const rolInfo = perfil.rol as { nombre?: string; es_admin?: boolean } | null;
  const esAdmin = !!rolInfo?.es_admin;

  const { data: puedeVerLeads } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "read",
  });

  return (
    <div className="flex min-h-[100dvh] bg-muted">
      <AdminSidebar permisos={{ leads: !!puedeVerLeads }} esAdmin={esAdmin} />
      <div className="flex flex-1 flex-col min-w-0">
        <AdminHeader
          nombre={perfil.nombre_completo}
          email={perfil.email}
          avatarUrl={perfil.avatar_url}
          rol={rolInfo?.nombre ?? ""}
        />
        <main className="flex-1 p-6 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
