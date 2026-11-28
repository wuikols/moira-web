import { createClient } from "@/lib/supabase/server";
import { TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";

export default async function WidgetSolicitudesPorTipo() {
  const supabase = await createClient();
  const { data } = await supabase.from("cotizaciones").select("tipo_evento");

  const datos = Object.entries(TIPO_EVENTO_LABEL)
    .map(([tipo, etiqueta]) => ({ etiqueta, cantidad: (data ?? []).filter((c) => c.tipo_evento === tipo).length }))
    .filter((d) => d.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad);
  const maximo = Math.max(1, ...datos.map((d) => d.cantidad));

  return (
    <div className="wg-caja bg-card border border-border p-4 h-full flex flex-col">
      <h2 className="wg-titulo text-sm text-muted-foreground mb-2 shrink-0 line-clamp-1">Solicitudes por tipo de evento</h2>
      {datos.length === 0 ? (
        <p className="m-auto text-sm text-muted-foreground text-center">Aún no hay solicitudes.</p>
      ) : (
        <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col [justify-content:safe_space-around] gap-2">
          {datos.map((d) => (
            <li key={d.etiqueta}>
              <div className="flex justify-between gap-2 text-sm">
                <span className="truncate text-foreground">{d.etiqueta}</span>
                <span className="font-semibold tabular-nums">{d.cantidad}</span>
              </div>
              <div className="wg-pista mt-1 h-2 rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${(d.cantidad / maximo) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
