import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";
import { historialMensual, inicioHistorial } from "./historialMensual";

export default async function WidgetClientesRegistrados() {
  const supabase = await createClient();
  const [{ count }, { data }] = await Promise.all([
    supabase.from("clientes").select("id", { count: "exact", head: true }),
    supabase.from("clientes").select("created_at").gte("created_at", inicioHistorial(6).toISOString()),
  ]);
  return (
    <WidgetCardKPI
      href="/admin/clientes"
      icon={Users}
      value={count ?? 0}
      label="Clientes registrados"
      historial={historialMensual((data ?? []).map((c) => ({ fecha: c.created_at })))}
    />
  );
}
