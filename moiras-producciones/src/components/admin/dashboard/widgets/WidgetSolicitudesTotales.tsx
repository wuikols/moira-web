import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ESTADO_LABEL } from "@/config/campos-solicitud";
import WidgetCardKPI from "./WidgetCardKPI";
import { historialMensual } from "./historialMensual";

export default async function WidgetSolicitudesTotales() {
  const supabase = await createClient();
  const { data } = await supabase.from("cotizaciones").select("created_at, estado");
  const filas = data ?? [];
  const detalle = Object.entries(ESTADO_LABEL)
    .map(([estado, etiqueta]) => ({ etiqueta, valor: filas.filter((f) => f.estado === estado).length }))
    .filter((d) => d.valor > 0);
  return (
    <WidgetCardKPI
      href="/admin/cotizaciones"
      icon={FileText}
      value={filas.length}
      label="Solicitudes totales"
      historial={historialMensual(filas.map((f) => ({ fecha: f.created_at })))}
      detalle={detalle}
    />
  );
}
