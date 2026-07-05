import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CotizacionesBoard from "@/components/admin/CotizacionesBoard";
import type { Cotizacion } from "@/types";

export const metadata: Metadata = { title: "Cotizaciones | Admin" };
export const revalidate = 0;

export default async function CotizacionesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cotizaciones")
    .select("*")
    .order("created_at", { ascending: false });
  const cotizaciones: Cotizacion[] = (data ?? []) as Cotizacion[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Cotizaciones</h1>
        <span className="text-sm text-muted-foreground">{cotizaciones.length} en total</span>
      </div>

      <CotizacionesBoard cotizacionesIniciales={cotizaciones} />
    </div>
  );
}
