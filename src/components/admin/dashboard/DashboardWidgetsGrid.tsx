"use client";

import { useMemo, useState, type ReactNode } from "react";
import { GridLayout, useContainerWidth, type EventCallback, type Layout, type LayoutItem } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import { GripVertical, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const COLS = 12;
const ROW_HEIGHT = 90;
const MARGIN: readonly [number, number] = [16, 16];
const CONTAINER_PADDING: readonly [number, number] = [0, 0];
/** Por debajo de esto el layout libre se apila a 1 columna, sin drag ni resize. */
const BREAKPOINT_MOVIL = 768;

export interface WidgetParaGrid {
  id: string;
  titulo: string;
  visible: boolean;
  node: ReactNode;
  /** Tamaño por defecto (del registro) para widgets que el usuario nunca redimensionó. */
  w: number;
  h: number;
  minW: number;
  minH: number;
  /** Geometría personal guardada — null si el usuario nunca tocó este widget. */
  x: number | null;
  y: number | null;
  wGuardado: number | null;
  hGuardado: number | null;
}

/** Acomoda en la grilla los widgets sin posición guardada, de izquierda a derecha
 *  envolviendo filas, a continuación de los que ya tienen x/y persistidos. */
function empaquetarLayout(widgets: WidgetParaGrid[]): LayoutItem[] {
  const conPosicion = widgets.filter((w) => w.x != null && w.y != null);
  const sinPosicion = widgets.filter((w) => w.x == null || w.y == null);

  const layout: LayoutItem[] = conPosicion.map((w) => ({
    i: w.id,
    x: w.x!,
    y: w.y!,
    w: w.wGuardado ?? w.w,
    h: w.hGuardado ?? w.h,
    minW: w.minW,
    minH: w.minH,
  }));

  let cursorX = 0;
  let cursorY = conPosicion.reduce((max, w) => Math.max(max, w.y! + (w.hGuardado ?? w.h)), 0);
  let alturaFila = 0;

  for (const w of sinPosicion) {
    if (cursorX + w.w > COLS) {
      cursorX = 0;
      cursorY += alturaFila;
      alturaFila = 0;
    }
    layout.push({ i: w.id, x: cursorX, y: cursorY, w: w.w, h: w.h, minW: w.minW, minH: w.minH });
    cursorX += w.w;
    alturaFila = Math.max(alturaFila, w.h);
  }

  return layout;
}

type Cambio = { widget_id: string; visible?: boolean; x?: number; y?: number; w?: number; h?: number };

function BotonesEdicion({ id, onOcultar, conHandle }: { id: string; onOcultar: (id: string) => void; conHandle: boolean }) {
  return (
    <div className="absolute -top-2 -right-2 z-20 flex gap-1">
      <button
        type="button"
        onClick={() => onOcultar(id)}
        className="flex items-center justify-center w-6 h-6 rounded-full bg-destructive text-destructive-foreground shadow-md hover:opacity-90"
        title="Ocultar widget"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      {conHandle && (
        <span
          className="widget-drag-handle flex items-center justify-center w-6 h-6 rounded-full bg-muted border border-border shadow-md cursor-grab active:cursor-grabbing"
          title="Arrastrar para mover"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  );
}

export default function DashboardWidgetsGrid({ widgetsIniciales }: { widgetsIniciales: WidgetParaGrid[] }) {
  const [widgets, setWidgets] = useState(widgetsIniciales);
  const [layout, setLayout] = useState<Layout>(() => empaquetarLayout(widgetsIniciales.filter((w) => w.visible)));
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const { width, containerRef, mounted } = useContainerWidth({ measureBeforeMount: true });

  const mapaWidgets = useMemo(() => new Map(widgets.map((w) => [w.id, w])), [widgets]);
  const ocultos = useMemo(() => widgets.filter((w) => !w.visible), [widgets]);
  const esMovil = mounted && width < BREAKPOINT_MOVIL;

  async function persistir(cambios: Cambio[]) {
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

  const handleDragOrResizeStop: EventCallback = (nuevoLayout) => {
    setLayout(nuevoLayout);
    void persistir(nuevoLayout.map((item) => ({ widget_id: item.i, x: item.x, y: item.y, w: item.w, h: item.h })));
  };

  function handleOcultar(id: string) {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: false } : w)));
    setLayout((prev) => prev.filter((item) => item.i !== id));
    void persistir([{ widget_id: id, visible: false }]);
  }

  function handleMostrar(id: string) {
    const widget = mapaWidgets.get(id);
    if (!widget) return;

    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, visible: true } : w)));

    const yaTienePosicion = widget.x != null && widget.y != null;
    const item: LayoutItem = yaTienePosicion
      ? {
          i: id,
          x: widget.x!,
          y: widget.y!,
          w: widget.wGuardado ?? widget.w,
          h: widget.hGuardado ?? widget.h,
          minW: widget.minW,
          minH: widget.minH,
        }
      : {
          i: id,
          x: 0,
          y: layout.reduce((max, it) => Math.max(max, it.y + it.h), 0),
          w: widget.w,
          h: widget.h,
          minW: widget.minW,
          minH: widget.minH,
        };

    setLayout((prev) => [...prev, item]);
    void persistir(
      yaTienePosicion
        ? [{ widget_id: id, visible: true }]
        : [{ widget_id: id, visible: true, x: item.x, y: item.y, w: item.w, h: item.h }]
    );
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

      <div ref={containerRef}>
        {!mounted ? null : esMovil ? (
          <div className="flex flex-col gap-4">
            {[...layout]
              .sort((a, b) => a.y - b.y || a.x - b.x)
              .map((item) => {
                const widget = mapaWidgets.get(item.i);
                if (!widget) return null;
                return (
                  <div key={item.i} className="relative">
                    {editando && <BotonesEdicion id={item.i} onOcultar={handleOcultar} conHandle={false} />}
                    <div className={cn("overflow-hidden rounded-xl", editando && "ring-2 ring-primary/20")}>{widget.node}</div>
                  </div>
                );
              })}
          </div>
        ) : (
          <GridLayout
            width={width}
            layout={layout}
            gridConfig={{ cols: COLS, rowHeight: ROW_HEIGHT, margin: MARGIN, containerPadding: CONTAINER_PADDING }}
            dragConfig={{ enabled: editando, handle: ".widget-drag-handle", threshold: 4 }}
            resizeConfig={{ enabled: editando, handles: ["se"] }}
            onLayoutChange={setLayout}
            onDragStop={handleDragOrResizeStop}
            onResizeStop={handleDragOrResizeStop}
          >
            {layout.map((item) => {
              const widget = mapaWidgets.get(item.i);
              if (!widget) return <div key={item.i} />;
              return (
                <div key={item.i} className="relative">
                  {editando && <BotonesEdicion id={item.i} onOcultar={handleOcultar} conHandle />}
                  <div className={cn("h-full overflow-hidden rounded-xl", editando && "ring-2 ring-primary/20")}>{widget.node}</div>
                </div>
              );
            })}
          </GridLayout>
        )}
      </div>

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
