import { createClient } from "@/lib/supabase/server";
import { formatCLP } from "@/lib/utils";
import Barras from "./Barras";
import { historialMensual } from "./historialMensual";

const compacto = new Intl.NumberFormat("es-CL", { notation: "compact", maximumFractionDigits: 1 });

export default async function WidgetPagos() {
  const supabase = await createClient();
  const hoy = new Date();
  const inicioMesISO = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);

  const [{ data: hitosData }, { data: pagosData }] = await Promise.all([
    supabase.from("contrato_hitos").select("monto, contrato_id, contratos!inner(estado)").eq("contratos.estado", "firmado"),
    supabase.from("pagos").select("monto, fecha_pago"),
  ]);

  const pagos = pagosData ?? [];
  const totalHitos = (hitosData ?? []).reduce((acc, h) => acc + (h.monto ?? 0), 0);
  const totalPagado = pagos.reduce((acc, p) => acc + (p.monto ?? 0), 0);
  const pendienteDeCobro = Math.max(0, totalHitos - totalPagado);
  const cobradoEsteMes = pagos
    .filter((p) => p.fecha_pago >= inicioMesISO)
    .reduce((acc, p) => acc + (p.monto ?? 0), 0);
  const historial = historialMensual(pagos.map((p) => ({ fecha: p.fecha_pago, valor: p.monto ?? 0 })));

  return (
    <div className="wg-caja bg-card border border-border p-4 h-full overflow-y-auto flex flex-col">
      <h2 className="wg-titulo wg-oculto-mini text-sm text-muted-foreground mb-2 shrink-0">Pagos</h2>
      <div className="flex flex-wrap gap-x-6 gap-y-1">
        <div>
          <p className="text-xs text-muted-foreground">Cobrado este mes</p>
          <p className="text-xl font-semibold tabular-nums text-success">{formatCLP(cobradoEsteMes)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Pendiente de cobro</p>
          <p className="text-xl font-semibold tabular-nums text-foreground">{formatCLP(pendienteDeCobro)}</p>
        </div>
      </div>
      {historial.some((h) => h.valor > 0) && (
        <Barras datos={historial} formato={(v) => (v ? compacto.format(v) : "—")} className="wg-spark mt-3" />
      )}
    </div>
  );
}
