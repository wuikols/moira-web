import { Download } from "lucide-react";
import { formatCLP, formatDate } from "@/lib/utils";
import type { Propuesta, PropuestaEstado } from "@/types";

const ESTADO_LABELS: Record<PropuestaEstado, string> = {
  enviada: "Enviada",
  vista: "Vista por el cliente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

const ESTADO_COLORS: Record<PropuestaEstado, string> = {
  enviada: "bg-secondary/20 text-secondary",
  vista: "bg-accent/15 text-accent",
  aprobada: "bg-success/15 text-success",
  rechazada: "bg-destructive/15 text-destructive",
};

export default function PropuestasHistorial({ propuestas }: { propuestas: Propuesta[] }) {
  if (propuestas.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Cotizaciones enviadas</h2>
      <div className="flex flex-col gap-3">
        {propuestas.map((p) => (
          <div key={p.id} className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">
                Versión {p.numero_version}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[p.estado]}`}
              >
                {ESTADO_LABELS[p.estado]}
              </span>
            </div>
            <p className="text-lg font-bold text-primary mb-1">{formatCLP(p.monto_total)}</p>
            <p className="text-xs text-muted-foreground mb-2">
              Enviada el {p.enviada_en ? formatDate(p.enviada_en) : "—"}
              {p.vista_en && ` · vista el ${formatDate(p.vista_en)}`}
            </p>
            {p.estado === "rechazada" && p.motivo_rechazo && (
              <p className="text-sm text-destructive bg-destructive/5 rounded-lg p-3 mb-2">
                <strong>Motivo del rechazo:</strong> {p.motivo_rechazo}
              </p>
            )}
            <a
              href={`/api/pdf/propuesta/${p.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              Ver PDF
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
