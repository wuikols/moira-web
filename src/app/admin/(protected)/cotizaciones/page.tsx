import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CotizacionesBoard from "@/components/admin/CotizacionesBoard";
import CrearCotizacionManualDialog from "@/components/admin/CrearCotizacionManualDialog";
import type { Cotizacion, UsuarioCrmBasico } from "@/types";

export const metadata: Metadata = { title: "Solicitudes | Admin" };
export const revalidate = 0;

export default async function CotizacionesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cotizaciones")
    .select("*")
    .order("created_at", { ascending: false });
  const cotizaciones: Cotizacion[] = (data ?? []) as Cotizacion[];

  const { data: puedeCrear } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "create",
  });

  const { data: usuarios } = await supabase
    .from("usuarios_crm")
    .select("id, username, nombre_completo")
    .eq("activo", true)
    .order("nombre_completo");

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Solicitudes</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{cotizaciones.length} en total</span>
          {puedeCrear && (
            <CrearCotizacionManualDialog usuarios={(usuarios ?? []) as UsuarioCrmBasico[]} />
          )}
        </div>
      </div>

      <CotizacionesBoard cotizacionesIniciales={cotizaciones} />
    </div>
  );
}
