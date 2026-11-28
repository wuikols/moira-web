import { HandCoins } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetCotizacionesProveedoresPendientes() {
  const supabase = await createClient();
  const { count } = await supabase.from("rfqs").select("id", { count: "exact", head: true }).eq("estado", "enviada");
  return (
    <WidgetCardKPI href="/admin/proyectos"
      icon={HandCoins}
      value={count ?? 0}
      label="Cotizaciones a proveedores esperando respuesta"
    />
  );
}
