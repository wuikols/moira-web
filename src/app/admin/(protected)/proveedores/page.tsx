import type { Metadata } from "next";
import Link from "next/link";
import { Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { estadoVencimiento } from "@/lib/utils";
import type { Proveedor, ProveedorDocumento } from "@/types";

export const metadata: Metadata = { title: "Proveedores | Admin" };
export const revalidate = 0;

const BADGE_ESTILOS: Record<string, string> = {
  vigente: "bg-success/15 text-success",
  por_vencer: "bg-secondary/20 text-secondary",
  vencido: "bg-destructive/15 text-destructive",
  sin_fecha: "bg-muted text-muted-foreground",
};

const BADGE_LABELS: Record<string, string> = {
  vigente: "Documentos vigentes",
  por_vencer: "Documento por vencer",
  vencido: "Documento vencido",
  sin_fecha: "Sin documentos",
};

function peorEstado(documentos: ProveedorDocumento[]): string {
  if (documentos.length === 0) return "sin_fecha";
  const estados = documentos.map((d) => estadoVencimiento(d.fecha_vencimiento));
  if (estados.includes("vencido")) return "vencido";
  if (estados.includes("por_vencer")) return "por_vencer";
  if (estados.includes("sin_fecha") && !estados.includes("vigente")) return "sin_fecha";
  return "vigente";
}

export default async function ProveedoresPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("proveedores")
    .select("*, proveedor_documentos(*)")
    .order("nombre");

  const proveedores = (data ?? []) as Proveedor[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Proveedores</h1>
        <Link
          href="/admin/proveedores/nuevo"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Nuevo proveedor
        </Link>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {proveedores.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Truck className="h-8 w-8 mx-auto mb-3" />
            <p>Aún no hay proveedores registrados.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Proveedor
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Contacto
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Documentos
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {proveedores.map((p) => {
                  const estado = peorEstado(p.proveedor_documentos ?? []);
                  return (
                    <tr key={p.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          href={`/admin/proveedores/${p.id}`}
                          className="font-medium text-foreground hover:text-primary transition-colors"
                        >
                          {p.nombre}
                        </Link>
                        <p className="text-xs text-muted-foreground">{p.rubro || "—"}</p>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">
                        {p.contacto_nombre || p.email || "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${BADGE_ESTILOS[estado]}`}
                        >
                          {BADGE_LABELS[estado]}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
