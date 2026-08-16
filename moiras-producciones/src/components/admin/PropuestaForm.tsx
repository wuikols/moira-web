"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCLP } from "@/lib/utils";
import type { PropuestaItem } from "@/types";

interface ItemForm {
  descripcion: string;
  cantidad: string;
  precio_unitario: string;
}

const ITEM_VACIO: ItemForm = { descripcion: "", cantidad: "1", precio_unitario: "" };

export default function PropuestaForm({
  cotizacionId,
  itemsIniciales,
  mensajeInicial,
  onEnviada,
}: {
  cotizacionId: string;
  itemsIniciales?: PropuestaItem[];
  mensajeInicial?: string;
  onEnviada?: () => void;
}) {
  const router = useRouter();
  const [items, setItems] = useState<ItemForm[]>(
    itemsIniciales?.length
      ? itemsIniciales.map((it) => ({
          descripcion: it.descripcion,
          cantidad: String(it.cantidad),
          precio_unitario: String(it.precio_unitario),
        }))
      : [ITEM_VACIO]
  );
  const [mensajeCliente, setMensajeCliente] = useState(mensajeInicial ?? "");
  const [enviando, setEnviando] = useState(false);

  const total = items.reduce((acc, it) => {
    const cantidad = Number(it.cantidad) || 0;
    const precio = Number(it.precio_unitario) || 0;
    return acc + cantidad * precio;
  }, 0);

  function actualizarItem(i: number, campo: keyof ItemForm, valor: string) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [campo]: valor } : it)));
  }

  function agregarItem() {
    setItems((prev) => [...prev, { ...ITEM_VACIO }]);
  }

  function quitarItem(i: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));
  }

  async function handleEnviar() {
    const itemsValidos = items.filter((it) => it.descripcion.trim() && Number(it.precio_unitario) >= 0);
    if (itemsValidos.length === 0) {
      sileo.error({ title: "Agrega al menos un ítem con descripción" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/admin/propuestas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cotizacion_id: cotizacionId,
          items: itemsValidos.map((it) => ({
            descripcion: it.descripcion,
            cantidad: Number(it.cantidad) || 1,
            precio_unitario: Number(it.precio_unitario) || 0,
          })),
          mensaje_cliente: mensajeCliente || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Error al enviar la cotización");
      }

      sileo.success({ title: "Cotización enviada al cliente" });
      setItems([{ ...ITEM_VACIO }]);
      setMensajeCliente("");
      router.refresh();
      onEnviada?.();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar la cotización" });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Nueva cotización</h2>

      <div className="flex flex-col gap-2">
        {items.map((it, i) => (
          <div key={i} className="flex gap-2 items-start">
            <Input
              placeholder="Descripción del ítem"
              value={it.descripcion}
              onChange={(e) => actualizarItem(i, "descripcion", e.target.value)}
              className="flex-1"
            />
            <Input
              type="number"
              placeholder="Cant."
              value={it.cantidad}
              onChange={(e) => actualizarItem(i, "cantidad", e.target.value)}
              className="w-20"
            />
            <Input
              type="number"
              placeholder="Precio unitario"
              value={it.precio_unitario}
              onChange={(e) => actualizarItem(i, "precio_unitario", e.target.value)}
              className="w-36"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => quitarItem(i)}
              disabled={items.length === 1}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={agregarItem} className="w-fit gap-1.5">
        <Plus className="h-3.5 w-3.5" />
        Agregar ítem
      </Button>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm font-medium text-muted-foreground">Total</span>
        <span className="text-xl font-bold text-primary">{formatCLP(total)}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mensaje-cliente">Mensaje para el cliente (opcional)</Label>
        <Textarea
          id="mensaje-cliente"
          rows={3}
          placeholder="Un mensaje personalizado que verá el cliente junto a la cotización..."
          value={mensajeCliente}
          onChange={(e) => setMensajeCliente(e.target.value)}
        />
      </div>

      <Button onClick={handleEnviar} disabled={enviando} className="w-full">
        {enviando ? "Enviando..." : "Guardar y enviar al cliente"}
      </Button>
    </div>
  );
}
