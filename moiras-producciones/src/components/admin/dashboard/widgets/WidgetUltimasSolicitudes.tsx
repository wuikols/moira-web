import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { ESTADO_LABEL, TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";

export default async function WidgetUltimasSolicitudes() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cotizaciones")
    .select("id, nombre_cliente, nombre_pareja, tipo_evento, estado, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  const cotizaciones = data ?? [];

  return (
    <div className="bg-card border border-border overflow-hidden h-full flex flex-col">
      <div className="wg-cabecera px-4 py-3 shrink-0 border-b border-border flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground truncate">Últimas solicitudes</h2>
        <Link href="/admin/cotizaciones" className="wg-enlace flex shrink-0 items-center gap-1 text-sm text-primary hover:underline">
          Ver todas <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {cotizaciones.length === 0 ? (
        <div className="m-auto p-4 text-center text-muted-foreground text-sm">Aún no hay solicitudes.</div>
      ) : (
        <ul className="flex-1 min-h-0 overflow-y-auto divide-y divide-border">
          {cotizaciones.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/cotizaciones/${c.id}`}
                className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {c.nombre_cliente}
                    {c.nombre_pareja && ` & ${c.nombre_pareja}`}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize mt-0.5">
                    {TIPO_EVENTO_LABEL[c.tipo_evento as keyof typeof TIPO_EVENTO_LABEL]} · {formatDate(c.created_at)}
                  </p>
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {ESTADO_LABEL[c.estado as keyof typeof ESTADO_LABEL]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
