import { CalendarClock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetEventosProximos7Dias() {
  const supabase = await createClient();
  const hoy = new Date();
  const hoyISO = hoy.toISOString().slice(0, 10);
  const en7DiasISO = new Date(hoy.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);

  const { count } = await supabase
    .from("proyectos")
    .select("id", { count: "exact", head: true })
    .gte("fecha_evento", hoyISO)
    .lte("fecha_evento", en7DiasISO)
    .neq("estado", "cancelado");

  return <WidgetCardKPI icon={CalendarClock} value={count ?? 0} label="Eventos próximos 7 días" />;
}
