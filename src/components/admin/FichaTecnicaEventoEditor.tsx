"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buttonVariants } from "@/components/ui/button";
import { cn, formatCLP } from "@/lib/utils";
import type { FichaTecnicaEvento } from "@/types";
import FichaTecnicaFotos from "./FichaTecnicaFotos";

// Konva accede a `document`/canvas en el import del módulo — no puede
// renderizarse en el servidor, ni siquiera dentro de un componente cliente.
const FichaTecnicaPlanoEditor = dynamic(() => import("./FichaTecnicaPlanoEditor"), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Cargando editor de plano...</p>,
});

interface ItemForm {
  descripcion: string;
  cantidad: string;
  precio_unitario: string;
}

function itemsAFormulario(ficha: FichaTecnicaEvento): ItemForm[] {
  const items = ficha.ficha_tecnica_items ?? [];
  if (!items.length) return [{ descripcion: "", cantidad: "1", precio_unitario: "" }];
  return [...items]
    .sort((a, b) => a.orden - b.orden)
    .map((it) => ({
      descripcion: it.descripcion,
      cantidad: String(it.cantidad),
      precio_unitario: String(it.precio_unitario),
    }));
}

export default function FichaTecnicaEventoEditor({
  ficha,
  puedeEditar,
  planoExportadoUrl,
}: {
  ficha: FichaTecnicaEvento;
  puedeEditar: boolean;
  planoExportadoUrl?: string | null;
}) {
  const router = useRouter();
  const congelada = Boolean(ficha.items_congelados_en);
  const [items, setItems] = useState<ItemForm[]>(itemsAFormulario(ficha));
  const [notas, setNotas] = useState(ficha.notas_tecnicas ?? "");
  const [guardandoItems, setGuardandoItems] = useState(false);
  const [guardandoNotas, setGuardandoNotas] = useState(false);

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

  async function guardarItems() {
    const itemsValidos = items
      .filter((it) => it.descripcion.trim())
      .map((it) => ({
        descripcion: it.descripcion.trim(),
        cantidad: Number(it.cantidad) || 0,
        precio_unitario: Number(it.precio_unitario) || 0,
      }));

    if (itemsValidos.length === 0) {
      sileo.error({ title: "Agrega al menos un ítem" });
      return;
    }

    setGuardandoItems(true);
    try {
      const res = await fetch(`/api/admin/fichas-tecnicas/${ficha.id}/items`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: itemsValidos }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "No se pudieron guardar los ítems");
      }
      sileo.success({ title: "Ítems guardados" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudieron guardar los ítems" });
    } finally {
      setGuardandoItems(false);
    }
  }

  async function guardarNotas() {
    setGuardandoNotas(true);
    try {
      const res = await fetch(`/api/admin/fichas-tecnicas/${ficha.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notas_tecnicas: notas }),
      });
      if (!res.ok) throw new Error("No se pudieron guardar las notas");
      sileo.success({ title: "Notas guardadas" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudieron guardar las notas" });
    } finally {
      setGuardandoNotas(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-foreground">Ítems del Anexo A</h2>
          <a
            href={`/api/pdf/ficha-tecnica/${ficha.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2 shrink-0")}
          >
            <Download className="h-3.5 w-3.5" />
            PDF
          </a>
        </div>

        {congelada && (
          <p className="text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
            Congelada al generar el contrato — ya no se puede editar. Si necesitas corregir algo,
            hazlo desde el contrato.
          </p>
        )}

        <div className="flex flex-col gap-2">
          {items.map((it, i) => (
            <div key={i} className="flex gap-2 items-start">
              <Input
                placeholder="Descripción del ítem"
                value={it.descripcion}
                onChange={(e) => actualizarItem(i, "descripcion", e.target.value)}
                disabled={congelada || !puedeEditar}
                className="flex-1"
              />
              <Input
                type="number"
                placeholder="Cant."
                value={it.cantidad}
                onChange={(e) => actualizarItem(i, "cantidad", e.target.value)}
                disabled={congelada || !puedeEditar}
                className="w-20"
              />
              <Input
                type="number"
                placeholder="Precio unit."
                value={it.precio_unitario}
                onChange={(e) => actualizarItem(i, "precio_unitario", e.target.value)}
                disabled={congelada || !puedeEditar}
                className="w-32"
              />
              {!congelada && puedeEditar && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => quitarItem(i)}
                  disabled={items.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {!congelada && puedeEditar && (
          <Button type="button" variant="outline" size="sm" onClick={agregarItem} className="w-fit gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Agregar ítem
          </Button>
        )}

        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm font-medium text-muted-foreground">Total</span>
          <span className="text-xl font-bold text-primary">{formatCLP(total)}</span>
        </div>

        {!congelada && puedeEditar && (
          <Button onClick={guardarItems} disabled={guardandoItems} className="w-full">
            {guardandoItems ? "Guardando..." : "Guardar ítems"}
          </Button>
        )}
      </div>

      <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-3">
        <Label htmlFor="notas-tecnicas">Notas técnicas</Label>
        <Textarea
          id="notas-tecnicas"
          rows={4}
          placeholder="Requerimientos de espacio, acceso, energía, u otras condiciones técnicas del evento..."
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
          disabled={!puedeEditar}
        />
        {puedeEditar && (
          <Button onClick={guardarNotas} disabled={guardandoNotas} variant="outline" className="w-fit">
            {guardandoNotas ? "Guardando..." : "Guardar notas"}
          </Button>
        )}
      </div>

      <FichaTecnicaPlanoEditor
        fichaTecnicaId={ficha.id}
        anchoSalonInicial={ficha.ancho_salon_m}
        largoSalonInicial={ficha.largo_salon_m}
        elementosIniciales={ficha.plano_elementos ?? []}
        planoExportadoUrl={planoExportadoUrl}
        puedeEditar={puedeEditar}
      />

      <FichaTecnicaFotos
        fichaTecnicaId={ficha.id}
        fotos={ficha.ficha_tecnica_fotos ?? []}
        puedeEditar={puedeEditar}
      />
    </div>
  );
}
