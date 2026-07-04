import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminSidebar from "@/components/admin/AdminSidebar";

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
    .select("activo, rol:roles(es_admin)")
    .eq("id", user.id)
    .maybeSingle();

  if (!perfil?.activo) {
    redirect("/admin/login");
  }

  const esAdmin = !!(perfil.rol as { es_admin?: boolean } | null)?.es_admin;

  const { data: puedeVerLeads } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "read",
  });

  return (
    <div className="flex min-h-[100dvh] bg-muted">
      <AdminSidebar permisos={{ leads: !!puedeVerLeads }} esAdmin={esAdmin} />
      <main className="flex-1 p-6 md:p-8 overflow-auto">{children}</main>
    </div>
  );
}
