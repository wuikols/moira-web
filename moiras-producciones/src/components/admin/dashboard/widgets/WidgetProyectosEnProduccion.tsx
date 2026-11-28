import { Briefcase } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetProyectosEnProduccion() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("proyectos")
    .select("nombre, fecha_evento")
    .eq("estado", "en_curso")
    .order("fecha_evento", { ascending: true });

  const proyectos = data ?? [];
  return (
    <WidgetCardKPI
      href="/admin/proyectos"
      icon={Briefcase}
      value={proyectos.length}
      label="Proyectos en producción"
      detalle={proyectos.map((p) => ({ etiqueta: p.nombre, valor: formatDate(p.fecha_evento) }))}
    />
  );
}
