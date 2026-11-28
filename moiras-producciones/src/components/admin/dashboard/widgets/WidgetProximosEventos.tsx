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
    <div className="bg-card border border-border overflow-hidden h-full flex flex-col">
      <div className="wg-cabecera px-4 py-3 shrink-0 border-b border-border flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground truncate">Próximos eventos</h2>
        <Link href="/admin/agenda" className="wg-enlace flex shrink-0 items-center gap-1 text-sm text-primary hover:underline">
          Ver todos <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {proyectos.length === 0 ? (
        <div className="m-auto p-4 text-center text-muted-foreground text-sm">No hay eventos próximos.</div>
      ) : (
        <ul className="flex-1 min-h-0 overflow-y-auto divide-y divide-border">
          {proyectos.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/proyectos/${p.id}`}
                className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{p.nombre}</p>
                  <p className="text-xs text-muted-foreground capitalize mt-0.5">
                    {formatDate(p.fecha_evento)}
                    <span className="wg-sub"> · {p.lugar_evento}</span>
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
