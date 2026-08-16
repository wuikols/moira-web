import { createClient } from "@/lib/supabase/server";
import GraficoIngresosPorMes, { type IngresoMes } from "@/components/admin/dashboard/GraficoIngresosPorMes";

const MESES_INGRESOS = 12;

function mesesRodantes(cantidad: number): string[] {
  const hoy = new Date();
  const meses: string[] = [];
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    meses.push(`${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`);
  }
  return meses;
}

export default async function WidgetIngresosPorMes() {
  const supabase = await createClient();
  const hoy = new Date();
  const hace12MesesISO = new Date(hoy.getFullYear(), hoy.getMonth() - (MESES_INGRESOS - 1), 1).toISOString();

  const { data: contratosData } = await supabase
    .from("contratos")
    .select("monto_total, firmado_en")
    .eq("estado", "firmado")
    .gte("firmado_en", hace12MesesISO);

  const meses = mesesRodantes(MESES_INGRESOS);
  const acumulado = new Map(meses.map((m) => [m, 0]));
  for (const c of contratosData ?? []) {
    if (!c.firmado_en) continue;
    const mes = c.firmado_en.slice(0, 7);
    if (acumulado.has(mes)) acumulado.set(mes, (acumulado.get(mes) ?? 0) + (c.monto_total ?? 0));
  }
  const datos: IngresoMes[] = meses.map((mes) => ({ mes, monto: acumulado.get(mes) ?? 0 }));

  return (
    <div className="bg-card rounded-xl border border-border p-5 h-full flex flex-col">
      <h2 className="font-semibold text-foreground mb-4 shrink-0">Ingresos por mes</h2>
      <div className="flex-1 min-h-0">
        <GraficoIngresosPorMes datos={datos} />
      </div>
    </div>
  );
}
