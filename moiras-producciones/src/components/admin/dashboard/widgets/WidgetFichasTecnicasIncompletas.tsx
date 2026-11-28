import { ClipboardList } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetFichasTecnicasIncompletas() {
  const supabase = await createClient();
  const [{ data: fichas }, { data: itemsFicha }] = await Promise.all([
    supabase.from("fichas_tecnicas").select("id"),
    supabase.from("ficha_tecnica_items").select("ficha_tecnica_id"),
  ]);

  const idsConItems = new Set((itemsFicha ?? []).map((i) => i.ficha_tecnica_id));
  const incompletas = (fichas ?? []).filter((f) => !idsConItems.has(f.id)).length;

  return (
    <WidgetCardKPI href="/admin/proyectos"
      icon={ClipboardList}
      value={incompletas}
      label="Fichas técnicas sin ítems cargados"
      colorClass="bg-accent/15 text-accent"
    />
  );
}
