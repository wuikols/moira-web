import { Download } from "lucide-react";
import { formatCLP, formatDate } from "@/lib/utils";
import type { Contrato, ContratoEstado } from "@/types";
import ContratoEliminarBoton from "./ContratoEliminarBoton";

const ESTADO_LABELS: Record<ContratoEstado, string> = {
  generado: "Enviado, esperando firma",
  firmado: "Firmado",
};

const ESTADO_COLORS: Record<ContratoEstado, string> = {
  generado: "bg-secondary/20 text-secondary",
  firmado: "bg-success/15 text-success",
};

export default function ContratosHistorial({
  contratos,
  esAdmin,
}: {
  contratos: Contrato[];
  esAdmin?: boolean;
}) {
  if (contratos.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Contratos</h2>
      <div className="flex flex-col gap-3">
        {contratos.map((c) => (
          <div key={c.id} className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">Versión {c.numero_version}</span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[c.estado]}`}
              >
                {ESTADO_LABELS[c.estado]}
              </span>
            </div>
            <p className="text-lg font-bold text-primary mb-1">{formatCLP(c.monto_total)}</p>
            <p className="text-xs text-muted-foreground mb-2">
              Enviado el {c.enviado_en ? formatDate(c.enviado_en) : "—"}
              {c.firmado_en && ` · firmado el ${formatDate(c.firmado_en)}`}
            </p>
            <div className="flex items-center justify-between">
              <a
                href={`/api/pdf/contrato/${c.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                Ver PDF
              </a>
              {esAdmin && <ContratoEliminarBoton contratoId={c.id} numeroVersion={c.numero_version} />}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
