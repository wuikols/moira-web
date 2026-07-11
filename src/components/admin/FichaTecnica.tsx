"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Package, Link2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCLP } from "@/lib/utils";
import type { BodegaEstadoDevolucion, BodegaItem, OciItem } from "@/types";

const ESTADO_LABEL: Record<BodegaEstadoDevolucion, string> = {
  pendiente: "En uso / retirado",
  bueno: "Devuelto en buen estado",
  danado: "Devuelto dañado",
  perdido: "Perdido",
};

const ESTADO_ESTILO: Record<BodegaEstadoDevolucion, string> = {
  pendiente: "bg-secondary/20 text-secondary",
  bueno: "bg-success/15 text-success",
  danado: "bg-destructive/15 text-destructive",
  perdido: "bg-destructive/15 text-destructive",
};

function FilaOciItem({
  item,
  bodegaItems,
}: {
  item: OciItem;
  bodegaItems: BodegaItem[];
}) {
  const router = useRouter();
  const [vinculando, setVinculando] = useState(false);
  const [fechaRetiro, setFechaRetiro] = useState(item.fecha_retiro ?? "");
  const [fechaDevolucion, setFechaDevolucion] = useState(item.fecha_devolucion ?? "");
  const [condicion, setCondicion] = useState<"bueno" | "danado" | "perdido">("bueno");
  const [guardando, setGuardando] = useState(false);

  async function vincular(bodegaItemId: string | null) {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/oci-items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bodega_item_id: bodegaItemId,
          fecha_retiro: fechaRetiro || null,
          fecha_devolucion: fechaDevolucion || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo vincular");

      if (data.warning) {
        sileo.warning({ title: data.warning });
      } else {
        sileo.success({ title: bodegaItemId ? "Vinculado a bodega" : "Desvinculado de bodega" });
      }
      setVinculando(false);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  async function registrarDevolucion() {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/oci-items/${item.id}/devolucion`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado_devolucion: condicion }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo registrar la devolución");

      sileo.success({ title: "Devolución registrada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo registrar" });
    } finally {
      setGuardando(false);
    }
  }

  const pendienteDevolucion = item.bodega_item_id && (!item.estado_devolucion || item.estado_devolucion === "pendiente");

  return (
    <div className="flex flex-col gap-2 text-sm py-3 border-b border-border last:border-0">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-medium text-foreground">{item.descripcion}</p>
          <p className="text-xs text-muted-foreground">{item.cantidad} unidad(es)</p>
        </div>
        <p className="text-muted-foreground">{formatCLP(item.precio_unitario_estimado)}</p>
      </div>

      {item.bodega_item_id ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary">
            <Package className="h-3 w-3" /> {item.bodega_item?.nombre ?? "Ítem de bodega"}
          </span>
          {item.estado_devolucion && (
            <span className={`px-2 py-0.5 rounded-full font-medium ${ESTADO_ESTILO[item.estado_devolucion]}`}>
              {ESTADO_LABEL[item.estado_devolucion]}
            </span>
          )}
          {!pendienteDevolucion && (
            <button
              type="button"
              onClick={() => vincular(null)}
              disabled={guardando}
              className="text-muted-foreground hover:text-destructive underline"
            >
              Quitar vínculo
            </button>
          )}
        </div>
      ) : (
        !vinculando && (
          <button
            type="button"
            onClick={() => setVinculando(true)}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline w-fit"
          >
            <Link2 className="h-3 w-3" /> Vincular a un ítem de bodega
          </button>
        )
      )}

      {vinculando && (
        <div className="flex flex-wrap items-end gap-2 bg-muted/50 rounded-lg p-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Ítem de bodega</label>
            <Select onValueChange={(v) => vincular(v as string)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Elegir...">
                  {(v: string) => bodegaItems.find((b) => b.id === v)?.nombre ?? "Elegir..."}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {bodegaItems.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Retiro</label>
            <Input
              type="date"
              value={fechaRetiro}
              onChange={(e) => setFechaRetiro(e.target.value)}
              className="w-36 h-9"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-muted-foreground">Devolución</label>
            <Input
              type="date"
              value={fechaDevolucion}
              onChange={(e) => setFechaDevolucion(e.target.value)}
              className="w-36 h-9"
            />
          </div>
          <Button variant="ghost" size="sm" onClick={() => setVinculando(false)}>
            Cancelar
          </Button>
        </div>
      )}

      {pendienteDevolucion && (
        <div className="flex flex-wrap items-center gap-2 bg-muted/50 rounded-lg p-3">
          <Undo2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-xs text-muted-foreground">Registrar devolución:</span>
          <Select value={condicion} onValueChange={(v) => setCondicion(v as typeof condicion)}>
            <SelectTrigger className="w-40 h-8 text-xs">
              <SelectValue>
                {(v: typeof condicion) =>
                  ({ bueno: "Buen estado", danado: "Dañado", perdido: "Perdido" })[v]
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="bueno">Buen estado</SelectItem>
              <SelectItem value="danado">Dañado</SelectItem>
              <SelectItem value="perdido">Perdido</SelectItem>
            </SelectContent>
          </Select>
          <Button size="sm" onClick={registrarDevolucion} disabled={guardando}>
            Confirmar
          </Button>
        </div>
      )}
    </div>
  );
}

export default function FichaTecnica({
  ociItems,
  bodegaItems,
}: {
  ociItems: OciItem[];
  bodegaItems: BodegaItem[];
}) {
  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Ficha Técnica Operativa (Bodega)</h2>
      {ociItems.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin ítems todavía.</p>
      ) : (
        <div className="flex flex-col">
          {ociItems.map((it) => (
            <FilaOciItem key={it.id} item={it} bodegaItems={bodegaItems} />
          ))}
        </div>
      )}
    </div>
  );
}
