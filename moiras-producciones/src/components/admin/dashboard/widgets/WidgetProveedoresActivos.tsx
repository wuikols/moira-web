import { Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { estadoVencimiento } from "@/lib/utils";

export default async function WidgetProveedoresActivos() {
  const supabase = await createClient();
  const [{ count: activos }, { data: documentos }] = await Promise.all([
    supabase.from("proveedores").select("id", { count: "exact", head: true }).eq("activo", true),
    supabase.from("proveedor_documentos").select("fecha_vencimiento").eq("tipo", "dpa"),
  ]);

  const dpaPorVencer = (documentos ?? []).filter((d) => {
    const estado = estadoVencimiento(d.fecha_vencimiento);
    return estado === "por_vencer" || estado === "vencido";
  }).length;

  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border h-full">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg shrink-0 bg-primary/10 text-primary">
        <Truck className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{activos ?? 0}</p>
        <p className="text-sm text-muted-foreground mt-1">Proveedores activos</p>
        {dpaPorVencer > 0 && (
          <p className="text-xs text-destructive mt-1">{dpaPorVencer} con DPA por vencer o vencido</p>
        )}
      </div>
    </div>
  );
}
