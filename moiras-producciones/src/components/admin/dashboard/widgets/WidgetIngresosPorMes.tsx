import { createClient } from "@/lib/supabase/server";
import { formatCLP } from "@/lib/utils";
import Barras from "./Barras";
import { historialMensual, inicioHistorial } from "./historialMensual";

const MESES = 12;
const compacto = new Intl.NumberFormat("es-CL", { notation: "compact", maximumFractionDigits: 1 });

export default async function WidgetIngresosPorMes() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("contratos")
    .select("monto_total, firmado_en")
    .eq("estado", "firmado")
    .gte("firmado_en", inicioHistorial(MESES).toISOString());

  const datos = historialMensual(
    (data ?? []).map((c) => ({ fecha: c.firmado_en, valor: c.monto_total ?? 0 })),
    MESES
  );
  const total = datos.reduce((acc, d) => acc + d.valor, 0);

  return (
    <div className="wg-caja bg-card border border-border p-4 h-full flex flex-col">
      <h2 className="wg-titulo text-sm text-muted-foreground mb-2 shrink-0 line-clamp-1">Ingresos por mes</h2>
      {total === 0 ? (
        <p className="m-auto text-sm text-muted-foreground text-center">Sin contratos firmados en 12 meses.</p>
      ) : (
        <>
          <p className="wg-total text-2xl font-semibold tabular-nums text-foreground mb-2">
            {formatCLP(total)} <span className="text-xs font-normal text-muted-foreground">12 meses</span>
          </p>
          <Barras className="wg-oculto-mini flex" datos={datos} formato={(v) => (v ? compacto.format(v) : "—")} />
        </>
      )}
    </div>
  );
}
