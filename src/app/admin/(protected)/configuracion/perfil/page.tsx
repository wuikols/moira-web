import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import ConfiguracionTabs from "@/components/admin/ConfiguracionTabs";
import PerfilForm from "@/components/admin/PerfilForm";
import PerfilFoto from "@/components/admin/PerfilFoto";
import PerfilCambiarPassword from "@/components/admin/PerfilCambiarPassword";

export const metadata: Metadata = { title: "Mi Perfil | Admin" };
export const revalidate = 0;

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const [{ data: perfil }, esAdmin] = await Promise.all([
    supabase
      .from("usuarios_crm")
      .select("nombre_completo, email, celular, avatar_url, rol:roles(nombre)")
      .eq("id", user.id)
      .maybeSingle(),
    esUsuarioAdmin(),
  ]);

  if (!perfil) {
    return (
      <p className="text-muted-foreground">
        No se pudo cargar tu perfil. Intenta recargar la página.
      </p>
    );
  }

  const rolInfo = perfil.rol as { nombre?: string } | null;

  return (
    <div className="max-w-3xl">
      <ConfiguracionTabs activa="perfil" esAdmin={esAdmin} />
      <h1 className="text-2xl font-bold text-foreground mb-1">Mi Perfil</h1>
      <p className="text-sm text-muted-foreground mb-8">
        Tus datos personales y credenciales de acceso al panel.
      </p>

      <div className="flex flex-col gap-6">
        <PerfilFoto avatarUrlActual={perfil.avatar_url} nombre={perfil.nombre_completo} />
        <PerfilForm
          nombreCompleto={perfil.nombre_completo}
          email={perfil.email}
          celular={perfil.celular ?? ""}
          rol={rolInfo?.nombre ?? ""}
        />
        <PerfilCambiarPassword />
      </div>
    </div>
  );
}
