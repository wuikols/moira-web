import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { Cotizacion, CotizacionEstado } from "@/types";

export const metadata: Metadata = { title: "Cotizaciones | Admin" };
export const revalidate = 0;

const ESTADO_LABELS: Record<CotizacionEstado, string> = {
  nueva: "Nueva",
  en_revision: "En revisión",
  cotizacion_enviada: "Cotización enviada",
  ganada: "Ganada",
  perdida: "Perdida",
};

const ESTADO_COLORS: Record<CotizacionEstado, string> = {
  nueva: "bg-accent/15 text-accent",
  en_revision: "bg-secondary/20 text-secondary",
  cotizacion_enviada: "bg-primary/15 text-primary",
  ganada: "bg-success/15 text-success",
  perdida: "bg-muted text-muted-foreground",
};

const PIPELINE: CotizacionEstado[] = [
  "nueva",
  "en_revision",
  "cotizacion_enviada",
  "ganada",
  "perdida",
];

export default async function CotizacionesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cotizaciones")
    .select("*")
    .order("created_at", { ascending: false });
  const cotizaciones: Cotizacion[] = (data ?? []) as Cotizacion[];

  const byEstado = PIPELINE.reduce(
    (acc, estado) => ({
      ...acc,
      [estado]: cotizaciones.filter((c) => c.estado === estado),
    }),
    {} as Record<CotizacionEstado, Cotizacion[]>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Cotizaciones</h1>
        <span className="text-sm text-muted-foreground">
          {cotizaciones.length} en total
        </span>
      </div>

      {/* Pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
        {PIPELINE.map((estado) => (
          <div key={estado} className="flex flex-col gap-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {ESTADO_LABELS[estado]}
              </span>
              <span className="text-xs font-bold text-foreground">
                {byEstado[estado].length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {byEstado[estado].slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  href={`/admin/cotizaciones/${c.id}`}
                  className="block p-3 bg-card rounded-lg border border-border hover:border-primary/30 hover:shadow-sm transition-all text-xs"
                >
                  <p className="font-semibold text-foreground line-clamp-1">
                    {c.nombre_cliente}
                    {c.nombre_pareja && ` & ${c.nombre_pareja}`}
                  </p>
                  <p className="text-muted-foreground capitalize">{c.tipo_evento}</p>
                  <p className="text-muted-foreground">{c.fecha_evento}</p>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Lista completa */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground">Todas las cotizaciones</h2>
        </div>

        {cotizaciones.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-3" />
            <p>Aún no hay cotizaciones. Aparecerán aquí cuando clientes completen el formulario.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Evento
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Fecha evento
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Creado
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(cotizaciones as Cotizacion[]).map((c) => (
                  <tr
                    key={c.id}
                    className="hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/admin/cotizaciones/${c.id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors"
                      >
                        {c.nombre_cliente}
                        {c.nombre_pareja && ` & ${c.nombre_pareja}`}
                      </Link>
                      <p className="text-xs text-muted-foreground">{c.email}</p>
                    </td>
                    <td className="px-4 py-4 capitalize text-foreground">
                      {c.tipo_evento}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {c.fecha_evento}
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[c.estado]}`}
                      >
                        {ESTADO_LABELS[c.estado]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
