"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCLP, formatDate } from "@/lib/utils";
import type { Rfq, RfqEstado } from "@/types";

const ESTADO_LABELS: Record<RfqEstado, string> = {
  borrador: "Borrador",
  enviada: "Enviada, esperando respuesta",
  respondida: "Respondida",
  cerrada: "Cerrada",
};

const ESTADO_COLORS: Record<RfqEstado, string> = {
  borrador: "bg-muted text-muted-foreground",
  enviada: "bg-secondary/20 text-secondary",
  respondida: "bg-success/15 text-success",
  cerrada: "bg-muted text-muted-foreground",
};

function RespuestaForm({ rfq }: { rfq: Rfq }) {
  const router = useRouter();
  const [precios, setPrecios] = useState<Record<string, string>>({});
  const [notas, setNotas] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function handleGuardar() {
    const items = (rfq.rfq_items ?? []).map((it) => ({
      id: it.id,
      precio_cotizado: Number(precios[it.id]) || 0,
    }));

    if (items.some((it) => it.precio_cotizado <= 0)) {
      sileo.error({ title: "Ingresa el precio cotizado para cada ítem" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/rfqs/${rfq.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, notas_respuesta: notas || undefined }),
      });
      if (!res.ok) throw new Error("Error al guardar");
      sileo.success({ title: "Respuesta registrada" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar la respuesta" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-3 pt-3 border-t border-border flex flex-col gap-2.5">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
        Registrar respuesta del proveedor
      </p>
      {(rfq.rfq_items ?? []).map((item) => (
        <div key={item.id} className="flex items-center gap-2 text-sm">
          <span className="flex-1">{item.descripcion}</span>
          <Input
            type="number"
            placeholder="Precio cotizado"
            className="w-40"
            value={precios[item.id] ?? ""}
            onChange={(e) => setPrecios((prev) => ({ ...prev, [item.id]: e.target.value }))}
          />
        </div>
      ))}
      <Textarea
        rows={2}
        placeholder="Notas de la respuesta (opcional)"
        value={notas}
        onChange={(e) => setNotas(e.target.value)}
      />
      <Button size="sm" onClick={handleGuardar} disabled={guardando} className="w-fit">
        {guardando ? "Guardando..." : "Guardar respuesta"}
      </Button>
    </div>
  );
}

export default function RfqsHistorial({ rfqs }: { rfqs: Rfq[] }) {
  if (rfqs.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Cotizaciones pedidas a proveedores</h2>
      <div className="flex flex-col gap-3">
        {rfqs.map((rfq) => (
          <div key={rfq.id} className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">
                {rfq.proveedor?.nombre ?? "Proveedor"}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[rfq.estado]}`}
              >
                {ESTADO_LABELS[rfq.estado]}
              </span>
            </div>
            <ul className="text-xs text-muted-foreground list-disc list-inside">
              {(rfq.rfq_items ?? []).map((item) => (
                <li key={item.id}>
                  {item.descripcion} × {item.cantidad}
                  {item.precio_cotizado != null && ` — ${formatCLP(item.precio_cotizado)}`}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground mt-2">
              Enviada el {rfq.enviada_en ? formatDate(rfq.enviada_en) : "—"}
              {rfq.respondida_en && ` · respondida el ${formatDate(rfq.respondida_en)}`}
            </p>

            {rfq.estado === "enviada" && <RespuestaForm rfq={rfq} />}
          </div>
        ))}
      </div>
    </div>
  );
}
