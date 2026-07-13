import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import PortafolioManager from "@/components/admin/PortafolioManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import type { PortafolioItem } from "@/types";

export const metadata: Metadata = { title: "Portafolio | Admin" };
export const revalidate = 0;

export default async function AdminPortafolioPage() {
  const supabase = await createClient();

  const { data: tienePermiso } = await supabase.rpc("has_permission", {
    p_recurso: "portafolio",
    p_accion: "read",
  });

  if (!tienePermiso) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">Portafolio</h1>
        <p className="text-muted-foreground">
          No tienes permiso para ver esta sección. Pídele a un administrador
          que te otorgue acceso a &quot;Portafolio&quot;.
        </p>
      </div>
    );
  }

  const [{ data }, esAdmin] = await Promise.all([
    supabase.from("portafolio").select("*").order("orden", { ascending: true }),
    esUsuarioAdmin(),
  ]);
  const items: PortafolioItem[] = (data ?? []) as PortafolioItem[];

  return (
    <ConfiguracionLayout activa="portafolio" esAdmin={esAdmin}>
      <div className="w-full">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-2xl font-bold text-foreground">Portafolio</h1>
          <span className="text-sm text-muted-foreground">
            {items.length} imágenes
          </span>
        </div>

        <PortafolioManager items={items} />
      </div>
    </ConfiguracionLayout>
  );
}
