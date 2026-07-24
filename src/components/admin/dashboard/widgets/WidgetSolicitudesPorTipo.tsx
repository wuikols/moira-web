import { createClient } from "@/lib/supabase/server";
import GraficoSolicitudesPorTipo, {
  type SolicitudPorTipo,
} from "@/components/admin/dashboard/GraficoSolicitudesPorTipo";
import { TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";
import type { EventoTipo } from "@/types";

export default async function WidgetSolicitudesPorTipo() {
  const supabase = await createClient();
  const { data } = await supabase.from("cotizaciones").select("tipo_evento");

  const datos: SolicitudPorTipo[] = (Object.keys(TIPO_EVENTO_LABEL) as EventoTipo[]).map((tipo) => ({
    tipo,
    cantidad: (data ?? []).filter((c) => c.tipo_evento === tipo).length,
  }));

  return (
    <div className="bg-card rounded-xl border border-border p-5 h-full">
      <h2 className="font-semibold text-foreground mb-4">Solicitudes por tipo de evento</h2>
      <GraficoSolicitudesPorTipo datos={datos} />
    </div>
  );
}
