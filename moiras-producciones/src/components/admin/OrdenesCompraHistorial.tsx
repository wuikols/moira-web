"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCLP, formatDate } from "@/lib/utils";
import type { OrdenCompra, OrdenCompraEstado } from "@/types";

const ESTADO_LABELS: Record<OrdenCompraEstado, string> = {
  borrador: "Borrador",
  enviada: "Enviada, esperando confirmación",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
};

const ESTADO_COLORS: Record<OrdenCompraEstado, string> = {
  borrador: "bg-muted text-muted-foreground",
  enviada: "bg-secondary/20 text-secondary",
  confirmada: "bg-success/15 text-success",
  cancelada: "bg-destructive/15 text-destructive",
};

export default function OrdenesCompraHistorial({ ordenes }: { ordenes: OrdenCompra[] }) {
  const router = useRouter();
  const [actualizando, setActualizando] = useState<string | null>(null);

  if (ordenes.length === 0) return null;

  async function actualizarEstado(id: string, estado: "confirmada" | "cancelada") {
    setActualizando(id);
    try {
      const res = await fetch(`/api/admin/ordenes-compra/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado }),
      });
      if (!res.ok) throw new Error("Error al guardar");
      sileo.success({ title: estado === "confirmada" ? "Orden confirmada" : "Orden cancelada" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo actualizar el estado" });
    } finally {
      setActualizando(null);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Órdenes de compra</h2>
      <div className="flex flex-col gap-3">
        {ordenes.map((oc) => (
          <div key={oc.id} className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">{oc.proveedor?.nombre}</span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[oc.estado]}`}
              >
                {ESTADO_LABELS[oc.estado]}
              </span>
            </div>
            <p className="text-lg font-bold text-primary mb-1">{formatCLP(oc.monto_total)}</p>
            <p className="text-xs text-muted-foreground mb-2">
              Enviada el {oc.enviada_en ? formatDate(oc.enviada_en) : "—"}
              {oc.confirmada_en && ` · confirmada el ${formatDate(oc.confirmada_en)}`}
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <a
                href={`/api/pdf/orden-compra/${oc.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
              >
                <Download className="h-3.5 w-3.5" />
                Ver PDF
              </a>

              {oc.estado === "enviada" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={actualizando === oc.id}
                    onClick={() => actualizarEstado(oc.id, "confirmada")}
                  >
                    Marcar confirmada
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={actualizando === oc.id}
                    onClick={() => actualizarEstado(oc.id, "cancelada")}
                  >
                    Marcar cancelada
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
