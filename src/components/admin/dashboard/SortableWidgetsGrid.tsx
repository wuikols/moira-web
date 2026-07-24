"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  arrayMove,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface WidgetParaGrid {
  id: string;
  titulo: string;
  tamano: 1 | 2 | 3;
  visible: boolean;
  node: ReactNode;
}

const COL_SPAN: Record<1 | 2 | 3, string> = {
  1: "sm:col-span-1",
  2: "sm:col-span-1 lg:col-span-2",
  3: "sm:col-span-2 lg:col-span-3",
};

function WidgetSortable({
  widget,
  editando,
  onOcultar,
}: {
  widget: WidgetParaGrid;
  editando: boolean;
  onOcultar: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id,
    disabled: !editando,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(COL_SPAN[widget.tamano], "relative", isDragging && "z-10 opacity-70")}
    >
      {editando && (
        <div className="absolute -top-2 -right-2 z-20 flex gap-1">
          <button
            type="button"
            onClick={() => onOcultar(widget.id)}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-destructive text-destructive-foreground shadow-md hover:opacity-90"
            title="Ocultar widget"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="flex items-center justify-center w-6 h-6 rounded-full bg-muted border border-border shadow-md cursor-grab active:cursor-grabbing"
            title="Arrastrar para reordenar"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <div className={cn("h-full", editando && "ring-2 ring-primary/20 rounded-xl")}>{widget.node}</div>
    </div>
  );
}

export default function SortableWidgetsGrid({ widgetsIniciales }: { widgetsIniciales: WidgetParaGrid[] }) {
  const [widgets, setWidgets] = useState(widgetsIniciales);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const visibles = useMemo(() => widgets.filter((w) => w.visible), [widgets]);
  const ocultos = useMemo(() => widgets.filter((w) => !w.visible), [widgets]);

  async function persistir(cambios: { widget_id: string; visible?: boolean; orden?: number }[]) {
    setGuardando(true);
    try {
      await fetch("/api/admin/dashboard-widgets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cambios }),
      });
    } finally {
      setGuardando(false);
    }
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setWidgets((prev) => {
      const visiblesIds = prev.filter((w) => w.visible).map((w) => w.id);
      const oldIndex = visiblesIds.indexOf(active.id as string);
      const newIndex = visiblesIds.indexOf(over.id as string);
      const nuevoOrdenVisibles = arrayMove(visiblesIds, oldIndex, newIndex);

      void persistir(nuevoOrdenVisibles.map((id, i) => ({ widget_id: id, orden: i })));

      const mapaWidgets = new Map(prev.map((w) => [w.id, w]));
      const ordenados = nuevoOrdenVisibles.map((id) => mapaWidgets.get(id)!);
      const ocultosSinCambio = prev.filter((w) => !w.visible);
      return [...ordenados, ...ocultosSinCambio];
    });
  }

  function handleOcultar(id: string) {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: false } : w)));
    void persistir([{ widget_id: id, visible: false }]);
  }

  function handleMostrar(id: string) {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: true } : w)));
    void persistir([{ widget_id: id, visible: true, orden: visibles.length }]);
  }

  return (
    <div>
      <div className="flex justify-end mb-3">
        <button
          type="button"
          onClick={() => setEditando((v) => !v)}
          className="text-sm text-primary hover:underline"
        >
          {editando ? (guardando ? "Guardando..." : "Listo") : "Personalizar widgets"}
        </button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={visibles.map((w) => w.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibles.map((w) => (
              <WidgetSortable key={w.id} widget={w} editando={editando} onOcultar={handleOcultar} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {editando && ocultos.length > 0 && (
        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-sm font-medium text-foreground mb-2">Widgets ocultos</p>
          <div className="flex flex-wrap gap-2">
            {ocultos.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => handleMostrar(w.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/70 transition-colors"
              >
                <Plus className="h-3 w-3" />
                {w.titulo}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
