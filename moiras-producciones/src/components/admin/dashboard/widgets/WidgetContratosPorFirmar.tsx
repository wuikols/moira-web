import { FileSignature } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetContratosPorFirmar() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("contratos")
    .select("id", { count: "exact", head: true })
    .eq("estado", "generado");
  return <WidgetCardKPI href="/admin/cotizaciones" icon={FileSignature} value={count ?? 0} label="Contratos por firmar" />;
}
