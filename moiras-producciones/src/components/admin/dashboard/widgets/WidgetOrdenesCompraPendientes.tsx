import { ShoppingCart } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetOrdenesCompraPendientes() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("ordenes_compra")
    .select("id", { count: "exact", head: true })
    .in("estado", ["borrador", "enviada"]);
  return <WidgetCardKPI href="/admin/proyectos" icon={ShoppingCart} value={count ?? 0} label="Órdenes de compra pendientes" />;
}
