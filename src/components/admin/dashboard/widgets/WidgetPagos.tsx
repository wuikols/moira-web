import { Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatCLP } from "@/lib/utils";

export default async function WidgetPagos() {
  const supabase = await createClient();
  const inicioMesISO = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);

  const [{ data: hitosData }, { data: pagosData }] = await Promise.all([
    supabase.from("contrato_hitos").select("monto, contrato_id, contratos!inner(estado)").eq("contratos.estado", "firmado"),
    supabase.from("pagos").select("monto, fecha_pago"),
  ]);

  const totalHitos = (hitosData ?? []).reduce((acc, h) => acc + (h.monto ?? 0), 0);
  const totalPagado = (pagosData ?? []).reduce((acc, p) => acc + (p.monto ?? 0), 0);
  const pendienteDeCobro = Math.max(0, totalHitos - totalPagado);
  const cobradoEsteMes = (pagosData ?? [])
    .filter((p) => p.fecha_pago >= inicioMesISO)
    .reduce((acc, p) => acc + (p.monto ?? 0), 0);

  return (
    <div className="bg-card rounded-xl border border-border p-6 flex flex-col h-full">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-success/10 mb-4">
        <Wallet className="h-5 w-5 text-success" />
      </div>
      <h2 className="font-semibold text-foreground mb-4">Pagos</h2>
      <div className="flex flex-col gap-3 flex-1">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Cobrado este mes</p>
          <p className="text-xl font-bold text-success">{formatCLP(cobradoEsteMes)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Pendiente de cobro</p>
          <p className="text-xl font-bold text-foreground">{formatCLP(pendienteDeCobro)}</p>
        </div>
      </div>
    </div>
  );
}
