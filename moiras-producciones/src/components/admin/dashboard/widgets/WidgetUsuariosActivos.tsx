import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetUsuariosActivos() {
  const supabase = await createClient();
  const { count } = await supabase.from("usuarios_crm").select("id", { count: "exact", head: true }).eq("activo", true);
  return <WidgetCardKPI href="/admin/configuracion/usuarios" icon={ShieldCheck} value={count ?? 0} label="Usuarios activos" colorClass="bg-muted text-muted-foreground" />;
}
