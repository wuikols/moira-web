import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getConfiguracionSitio, getLogosSitio } from "@/lib/config-sitio";
import ConfiguracionSitioManager from "@/components/admin/ConfiguracionSitioManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import { esUsuarioAdmin } from "@/lib/crm/auth";

export const metadata: Metadata = { title: "Empresa y sitio | Admin" };
export const revalidate = 0;

export default async function ConfiguracionSitioPage() {
  const supabase = await createClient();
  const { data: puedeEditar } = await supabase.rpc("has_permission", {
    p_recurso: "configuracion",
    p_accion: "edit",
  });

  if (!puedeEditar) {
    redirect("/admin");
  }

  const config = await getConfiguracionSitio();
  const logos = await getLogosSitio();
  const esAdmin = await esUsuarioAdmin();

  if (!config) {
    return (
      <p className="text-muted-foreground">
        No se pudo cargar la configuración. Intenta recargar la página.
      </p>
    );
  }

  return (
    <ConfiguracionLayout activa="sitio" esAdmin={esAdmin}>
      <div className="w-full">
        <h1 className="text-2xl font-bold text-foreground mb-1">Empresa y sitio</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Logo, colores, datos de la empresa y redes sociales — los cambios se reflejan en el sitio
          público y en los documentos (contratos, órdenes de compra) al instante.
        </p>

        <ConfiguracionSitioManager config={config} logos={logos} />
      </div>
    </ConfiguracionLayout>
  );
}
