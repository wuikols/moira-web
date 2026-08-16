"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCLP, estadoVencimiento } from "@/lib/utils";
import type { Proveedor, Rfq } from "@/types";

const CLAUSULA_DEFAULT =
  "En caso de que el Proveedor no cumpla con el cronograma de entrega/acceso acordado en esta Orden de Compra, sin que medie caso fortuito o fuerza mayor debidamente notificado con al menos 48 horas de anticipación, Moiras Producciones podrá aplicar una penalización equivalente al 10% del monto total de esta orden por cada día de retraso, con un tope máximo del 30% del monto total. Si el retraso compromete la ejecución del evento, Moiras Producciones podrá contratar un servicio de reemplazo con cargo al Proveedor y/o poner término a la presente orden sin responsabilidad para Moiras Producciones.";

interface ItemForm {
  descripcion: string;
  cantidad: string;
  precio_unitario: string;
}

export default function OrdenCompraForm({
  proyectoId,
  proveedores,
  rfqsRespondidas,
}: {
  proyectoId: string;
  proveedores: Proveedor[];
  rfqsRespondidas: Rfq[];
}) {
  const router = useRouter();
  const [proveedorId, setProveedorId] = useState("");
  const [rfqId, setRfqId] = useState<string | undefined>();
  const [items, setItems] = useState<ItemForm[]>([
    { descripcion: "", cantidad: "1", precio_unitario: "" },
  ]);
  const [cronograma, setCronograma] = useState("");
  const [clausula, setClausula] = useState(CLAUSULA_DEFAULT);
  const [enviando, setEnviando] = useState(false);

  const rfqDelProveedor = rfqsRespondidas.find((r) => r.proveedor_id === proveedorId);

  useEffect(() => {
    if (rfqDelProveedor) {
      setRfqId(rfqDelProveedor.id);
      setItems(
        (rfqDelProveedor.rfq_items ?? []).map((it) => ({
          descripcion: it.descripcion,
          cantidad: String(it.cantidad),
          precio_unitario: String(it.precio_cotizado ?? ""),
        }))
      );
    } else {
      setRfqId(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proveedorId]);

  const proveedor = proveedores.find((p) => p.id === proveedorId);
  const documentos = proveedor?.proveedor_documentos ?? [];
  const dpaVigente = documentos
    .filter((d) => d.tipo === "dpa")
    .some((d) => estadoVencimiento(d.fecha_vencimiento) === "vigente");

  const total = items.reduce(
    (acc, it) => acc + (Number(it.cantidad) || 0) * (Number(it.precio_unitario) || 0),
    0
  );

  function actualizarItem(i: number, campo: keyof ItemForm, valor: string) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [campo]: valor } : it)));
  }

  function agregarItem() {
    setItems((prev) => [...prev, { descripcion: "", cantidad: "1", precio_unitario: "" }]);
  }

  function quitarItem(i: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));
  }

  async function handleEnviar() {
    if (!proveedorId) {
      sileo.error({ title: "Selecciona un proveedor" });
      return;
    }
    const itemsValidos = items.filter(
      (it) => it.descripcion.trim() && Number(it.cantidad) > 0 && Number(it.precio_unitario) >= 0
    );
    if (itemsValidos.length === 0) {
      sileo.error({ title: "Agrega al menos un ítem con descripción, cantidad y precio" });
      return;
    }
    if (!clausula.trim()) {
      sileo.error({ title: "La cláusula de penalización no puede quedar vacía" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/admin/ordenes-compra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proyecto_id: proyectoId,
          proveedor_id: proveedorId,
          rfq_id: rfqId,
          cronograma_acceso: cronograma || undefined,
          clausula_penalizacion: clausula,
          items: itemsValidos.map((it) => ({
            descripcion: it.descripcion,
            cantidad: Number(it.cantidad),
            precio_unitario: Number(it.precio_unitario),
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo crear la orden de compra");

      sileo.success({ title: "Orden de compra generada y enviada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo generar la orden" });
    } finally {
      setEnviando(false);
    }
  }

  if (proveedores.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Generar orden de compra</h2>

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
        {rfqDelProveedor && (
          <p className="text-xs text-success">
            Ítems prellenados desde la cotización respondida por este proveedor.
          </p>
        )}
      </div>

      {proveedorId && !dpaVigente && (
        <p className="text-xs text-destructive bg-destructive/10 rounded-lg p-2.5">
          Este proveedor no tiene un DPA vigente. Si esta orden involucra datos personales de
          invitados/clientes, regulariza el documento antes de continuar.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label>Ítems</Label>
        {items.map((it, i) => (
          <div key={i} className="flex gap-2 items-start">
            <Input
              placeholder="Descripción"
              value={it.descripcion}
              onChange={(e) => actualizarItem(i, "descripcion", e.target.value)}
              className="flex-1"
            />
            <Input
              type="number"
              placeholder="Cant."
              value={it.cantidad}
              onChange={(e) => actualizarItem(i, "cantidad", e.target.value)}
              className="w-24"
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
        <Label htmlFor="cronograma">Cronograma de acceso</Label>
        <Textarea
          id="cronograma"
          rows={2}
          placeholder="Ej: montaje el 10/08 desde las 09:00, desmontaje el 11/08 hasta las 14:00"
          value={cronograma}
          onChange={(e) => setCronograma(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="clausula">Cláusula de penalización por retraso</Label>
        <Textarea
          id="clausula"
          rows={4}
          value={clausula}
          onChange={(e) => setClausula(e.target.value)}
        />
      </div>

      <Button onClick={handleEnviar} disabled={enviando} className="w-full">
        {enviando ? "Generando..." : "Generar y enviar orden de compra"}
      </Button>
    </div>
  );
}
