import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetSolicitudesTotales() {
  const supabase = await createClient();
  const { count } = await supabase.from("cotizaciones").select("id", { count: "exact", head: true });
  return <WidgetCardKPI icon={FileText} value={count ?? 0} label="Solicitudes totales" />;
}
