import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export default async function WidgetProximosEventos() {
  const supabase = await createClient();
  const hoyISO = new Date().toISOString().slice(0, 10);

  const { data } = await supabase
    .from("proyectos")
    .select("id, nombre, tipo_evento, fecha_evento, lugar_evento")
    .gte("fecha_evento", hoyISO)
    .neq("estado", "cancelado")
    .order("fecha_evento", { ascending: true })
    .limit(5);

  const proyectos = data ?? [];

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden h-full flex flex-col">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Próximos eventos</h2>
        <Link href="/admin/agenda" className="flex items-center gap-1 text-sm text-primary hover:underline">
          Ver todos <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {proyectos.length === 0 ? (
        <div className="py-14 text-center text-muted-foreground text-sm flex-1">No hay eventos próximos.</div>
      ) : (
        <ul className="divide-y divide-border">
          {proyectos.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/proyectos/${p.id}`}
                className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{p.nombre}</p>
                  <p className="text-xs text-muted-foreground capitalize mt-0.5">
                    {p.lugar_evento} · {formatDate(p.fecha_evento)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
