import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Proyecto, ProyectoEstado } from "@/types";

export const metadata: Metadata = { title: "Proyectos | Admin" };
export const revalidate = 0;

const ESTADO_LABELS: Record<ProyectoEstado, string> = {
  planificacion: "Planificación",
  en_curso: "En curso",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

const ESTADO_COLORS: Record<ProyectoEstado, string> = {
  planificacion: "bg-accent/15 text-accent",
  en_curso: "bg-primary/15 text-primary",
  finalizado: "bg-success/15 text-success",
  cancelado: "bg-muted text-muted-foreground",
};

export default async function ProyectosPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("proyectos")
    .select("*, productor:usuarios_crm!proyectos_productor_id_fkey(nombre_completo)")
    .order("created_at", { ascending: false });

  const proyectos = (data ?? []) as (Proyecto & { productor?: { nombre_completo: string } | null })[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Proyectos</h1>
        <span className="text-sm text-muted-foreground">{proyectos.length} en total</span>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {proyectos.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Briefcase className="h-8 w-8 mx-auto mb-3" />
            <p>Aún no hay proyectos. Se crean automáticamente cuando un cliente firma su contrato.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Proyecto
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Fecha evento
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Productor
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {proyectos.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <Link
                        href={`/admin/proyectos/${p.id}`}
                        className="font-medium text-foreground hover:text-primary transition-colors"
                      >
                        {p.nombre}
                      </Link>
                      <p className="text-xs text-muted-foreground capitalize">{p.tipo_evento}</p>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground">{p.fecha_evento}</td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {p.productor?.nombre_completo ?? "Sin asignar"}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[p.estado]}`}
                      >
                        {ESTADO_LABELS[p.estado]}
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
