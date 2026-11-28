import { CalendarClock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetEventosProximos7Dias() {
  const supabase = await createClient();
  const hoy = new Date();
  const hoyISO = hoy.toISOString().slice(0, 10);
  const en7DiasISO = new Date(hoy.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);

  const { data } = await supabase
    .from("proyectos")
    .select("nombre, fecha_evento")
    .gte("fecha_evento", hoyISO)
    .lte("fecha_evento", en7DiasISO)
    .neq("estado", "cancelado")
    .order("fecha_evento", { ascending: true });

  const eventos = data ?? [];
  return (
    <WidgetCardKPI
      href="/admin/agenda"
      icon={CalendarClock}
      value={eventos.length}
      label="Eventos próximos 7 días"
      detalle={eventos.map((e) => ({ etiqueta: e.nombre, valor: formatDate(e.fecha_evento) }))}
    />
  );
}
