import { Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";
import { estadoVencimiento } from "@/lib/utils";

export default async function WidgetProveedoresActivos() {
  const supabase = await createClient();
  const [{ count: activos }, { data: documentos }] = await Promise.all([
    supabase.from("proveedores").select("id", { count: "exact", head: true }).eq("activo", true),
    supabase.from("proveedor_documentos").select("fecha_vencimiento").eq("tipo", "dpa"),
  ]);

  const dpaPorVencer = (documentos ?? []).filter((d) => {
    const estado = estadoVencimiento(d.fecha_vencimiento);
    return estado === "por_vencer" || estado === "vencido";
  }).length;

  return (
    <WidgetCardKPI
      href="/admin/proveedores"
      icon={Truck}
      value={activos ?? 0}
      label="Proveedores activos"
      alerta={dpaPorVencer > 0 ? `${dpaPorVencer} con DPA por vencer o vencido` : undefined}
    />
  );
}
