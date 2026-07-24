import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetClientesRegistrados() {
  const supabase = await createClient();
  const { count } = await supabase.from("clientes").select("id", { count: "exact", head: true });
  return <WidgetCardKPI icon={Users} value={count ?? 0} label="Clientes registrados" />;
}
