import { PackageSearch } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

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
    <WidgetCardKPI
      href="/admin/bodega"
      icon={PackageSearch}
      value={itemsActivos ?? 0}
      label="Ítems activos en bodega"
      alerta={(porDevolver ?? 0) > 0 ? `${porDevolver} por devolver` : undefined}
    />
  );
}
