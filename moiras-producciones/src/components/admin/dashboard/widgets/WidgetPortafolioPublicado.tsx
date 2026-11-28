import { Image as ImageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import WidgetCardKPI from "./WidgetCardKPI";

export default async function WidgetPortafolioPublicado() {
  const supabase = await createClient();
  const [{ count: total }, { count: destacados }] = await Promise.all([
    supabase.from("portafolio").select("id", { count: "exact", head: true }),
    supabase.from("portafolio").select("id", { count: "exact", head: true }).eq("destacado", true),
  ]);

  return (
    <WidgetCardKPI
      href="/admin/portafolio"
      icon={ImageIcon}
      value={total ?? 0}
      label="Proyectos en el portafolio"
      nota={(destacados ?? 0) > 0 ? `${destacados} destacados` : undefined}
      colorClass="bg-muted text-muted-foreground"
    />
  );
}
