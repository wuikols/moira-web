"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { estadoVencimiento } from "@/lib/utils";
import type { Proveedor } from "@/types";

interface ItemCotizable {
  id: string;
  descripcion: string;
  cantidad: number;
}

/** Cuelga de un Proyecto ya contratado (ítems con seguimiento de bodega) o de
 *  una Solicitud sin contratar todavía (ítems de la Ficha Técnica) — nunca
 *  de ambos. Define de qué columna cuelga cada ítem al mandar la solicitud. */
type Contexto = { tipo: "proyecto"; id: string } | { tipo: "cotizacion"; id: string };

export default function RfqForm({
  contexto,
  items,
  proveedores,
}: {
  contexto: Contexto;
  items: ItemCotizable[];
  proveedores: Proveedor[];
}) {
  const router = useRouter();
  const [proveedorId, setProveedorId] = useState("");
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);

  const proveedor = proveedores.find((p) => p.id === proveedorId);
  const documentos = proveedor?.proveedor_documentos ?? [];
  const dpaEstado = documentos.some((d) => d.tipo === "dpa")
    ? documentos
        .filter((d) => d.tipo === "dpa")
        .map((d) => estadoVencimiento(d.fecha_vencimiento))
        .includes("vigente")
      ? "vigente"
      : "no_vigente"
    : "sin_dpa";

  function toggleItem(id: string) {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleEnviar() {
    if (!proveedorId) {
      sileo.error({ title: "Selecciona un proveedor" });
      return;
    }
    const itemsSeleccionados = items
      .filter((it) => seleccionados.has(it.id))
      .map((it) =>
        contexto.tipo === "proyecto"
          ? { oci_item_id: it.id, descripcion: it.descripcion, cantidad: it.cantidad }
          : { ficha_tecnica_item_id: it.id, descripcion: it.descripcion, cantidad: it.cantidad }
      );

    if (itemsSeleccionados.length === 0) {
      sileo.error({ title: "Selecciona al menos un ítem" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/admin/rfqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proyecto_id: contexto.tipo === "proyecto" ? contexto.id : undefined,
          cotizacion_id: contexto.tipo === "cotizacion" ? contexto.id : undefined,
          proveedor_id: proveedorId,
          mensaje: mensaje || undefined,
          items: itemsSeleccionados,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar la solicitud");

      sileo.success({ title: "Solicitud de cotización enviada" });
      setSeleccionados(new Set());
      setMensaje("");
      setProveedorId("");
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }

  if (items.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Solicitar cotización a proveedor</h2>

      <div className="flex flex-col gap-1.5">
        <Label>Proveedor</Label>
        <Select value={proveedorId} onValueChange={(v) => setProveedorId(v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder="Selecciona un proveedor">
              {() => proveedores.find((p) => p.id === proveedorId)?.nombre}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {proveedores.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {proveedorId && dpaEstado !== "vigente" && (
        <p className="text-xs text-destructive bg-destructive/10 rounded-lg p-2.5">
          {dpaEstado === "sin_dpa"
            ? "Este proveedor no tiene un DPA registrado."
            : "El DPA de este proveedor está vencido o por vencer."}{" "}
          Si esta solicitud involucra datos personales de invitados/clientes, regulariza el
          documento antes de continuar.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label>Ítems a cotizar</Label>
        <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
          {items.map((item) => (
            <label
              key={item.id}
              className="flex items-center gap-2.5 text-sm py-1 cursor-pointer"
            >
              <Checkbox
                checked={seleccionados.has(item.id)}
                onCheckedChange={() => toggleItem(item.id)}
              />
              <span>
                {item.descripcion} <span className="text-muted-foreground">× {item.cantidad}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mensaje-rfq">Mensaje (opcional)</Label>
        <Textarea
          id="mensaje-rfq"
          rows={2}
          placeholder="Detalles adicionales para el proveedor..."
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
        />
      </div>

      <Button onClick={handleEnviar} disabled={enviando} className="w-full">
        {enviando ? "Enviando..." : "Enviar solicitud"}
      </Button>
    </div>
  );
}
