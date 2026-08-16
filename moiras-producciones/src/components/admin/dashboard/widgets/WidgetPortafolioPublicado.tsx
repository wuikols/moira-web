import { Image as ImageIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function WidgetPortafolioPublicado() {
  const supabase = await createClient();
  const [{ count: total }, { count: destacados }] = await Promise.all([
    supabase.from("portafolio").select("id", { count: "exact", head: true }),
    supabase.from("portafolio").select("id", { count: "exact", head: true }).eq("destacado", true),
  ]);

  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border h-full">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg shrink-0 bg-muted text-muted-foreground">
        <ImageIcon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{total ?? 0}</p>
        <p className="text-sm text-muted-foreground mt-1">Proyectos en el portafolio</p>
        {(destacados ?? 0) > 0 && (
          <p className="text-xs text-muted-foreground mt-1">{destacados} destacados</p>
        )}
      </div>
    </div>
  );
}
