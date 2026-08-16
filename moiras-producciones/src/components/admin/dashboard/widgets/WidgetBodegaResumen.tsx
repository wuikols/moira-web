import { PackageSearch } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function WidgetBodegaResumen() {
  const supabase = await createClient();
  const [{ count: itemsActivos }, { count: porDevolver }] = await Promise.all([
    supabase.from("bodega_items").select("id", { count: "exact", head: true }).eq("activo", true),
    supabase
      .from("oci_items")
      .select("id", { count: "exact", head: true })
      .eq("estado_devolucion", "pendiente"),
  ]);

  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border h-full">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg shrink-0 bg-primary/10 text-primary">
        <PackageSearch className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{itemsActivos ?? 0}</p>
        <p className="text-sm text-muted-foreground mt-1">Ítems activos en bodega</p>
        {(porDevolver ?? 0) > 0 && (
          <p className="text-xs text-destructive mt-1">{porDevolver} por devolver</p>
        )}
      </div>
    </div>
  );
}
