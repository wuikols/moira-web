import { Briefcase } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetProyectosEnProduccion() {
  const supabase = await createClient();
  const { count } = await supabase
    .from("proyectos")
    .select("id", { count: "exact", head: true })
    .eq("estado", "en_curso");
  return <WidgetCardKPI icon={Briefcase} value={count ?? 0} label="Proyectos en producción" />;
}
