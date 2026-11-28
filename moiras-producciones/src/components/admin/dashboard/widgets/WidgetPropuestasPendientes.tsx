import { Send } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetPropuestasPendientes() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("propuestas")
    .select("id", { count: "exact", head: true })
    .in("estado", ["enviada", "vista"]);
  return (
    <WidgetCardKPI href="/admin/cotizaciones"
      icon={Send}
      value={count ?? 0}
      label="Propuestas esperando respuesta"
      colorClass="bg-secondary/20 text-secondary"
    />
  );
}
