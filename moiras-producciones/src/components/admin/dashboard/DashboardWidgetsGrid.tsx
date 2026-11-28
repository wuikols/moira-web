"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { sileo } from "sileo";
import { cn } from "@/lib/utils";

const COLS = 12;
const ALTO_FILA = 90;
const SEPARACION = 16;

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

type Item = WidgetParaGrid & { ancho: number; alto: number };

const limitar = (valor: number, min: number, max: number) => Math.min(max, Math.max(min, valor));

/** Primero los widgets con posición guardada (por fila y columna), después el
 *  resto en el orden en que llegan del servidor. */
function ordenInicial(widgets: WidgetParaGrid[]): Item[] {
  const posicion = (w: WidgetParaGrid) => (w.y == null ? Number.MAX_SAFE_INTEGER : w.y * COLS + (w.x ?? 0));
  return [...widgets]
    .sort((a, b) => posicion(a) - posicion(b))
    .map((w) => ({
      ...w,
      ancho: limitar(w.wGuardado ?? w.w, w.minW, COLS),
      alto: Math.max(w.minH, w.hGuardado ?? w.h),
    }));
}

/** Traduce orden y tamaños a coordenadas de una grilla de 12 columnas, que es
 *  como se guardan en usuario_dashboard_widgets. */
function aCambios(items: Item[]) {
  let x = 0;
  let y = 0;
  let altoFila = 0;
  return items
    .filter((i) => i.visible)
    .map((i, orden) => {
      if (x + i.ancho > COLS) {
        x = 0;
        y += altoFila;
        altoFila = 0;
      }
      const cambio = { widget_id: i.id, visible: true, orden, x, y, w: i.ancho, h: i.alto };
      x += i.ancho;
      altoFila = Math.max(altoFila, i.alto);
      return cambio;
    });
}

export default function DashboardWidgetsGrid({ widgetsIniciales }: { widgetsIniciales: WidgetParaGrid[] }) {
  const [items, setItems] = useState<Item[]>(() => ordenInicial(widgetsIniciales));
  const [editando, setEditando] = useState(false);
  const [arrastrado, setArrastrado] = useState<string | null>(null);
  const grilla = useRef<HTMLDivElement>(null);
  // Los eventos de puntero llegan más rápido que los renders: la lista vigente vive acá.
  const vigentes = useRef(items);
  const enfocar = useRef<string | null>(null);
  const guardado = useRef<Promise<unknown>>(Promise.resolve());

  function actualizar(siguientes: Item[]) {
    vigentes.current = siguientes;
    setItems(siguientes);
  }

  function persistir(cambios: { widget_id: string; visible?: boolean }[]) {
    // En serie, para que un guardado lento no pise a uno posterior.
    guardado.current = guardado.current.then(async () => {
      try {
        const res = await fetch("/api/admin/dashboard-widgets", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cambios }),
        });
        if (!res.ok) throw new Error();
      } catch {
        sileo.error({ title: "No se pudo guardar la disposición del Dashboard" });
      }
    });
  }

  const guardarDisposicion = () => persistir(aCambios(vigentes.current));

  function mover(id: string, destino: string) {
    const lista = [...vigentes.current];
    const desde = lista.findIndex((i) => i.id === id);
    const hasta = lista.findIndex((i) => i.id === destino);
    if (desde < 0 || hasta < 0 || desde === hasta) return;
    const [item] = lista.splice(desde, 1);
    lista.splice(hasta, 0, item);
    actualizar(lista);
  }

  function redimensionar(id: string, ancho: number, alto: number) {
    actualizar(
      vigentes.current.map((i) =>
        i.id === id ? { ...i, ancho: limitar(ancho, i.minW, COLS), alto: Math.max(i.minH, alto) } : i
      )
    );
  }

  /** Sigue el puntero hasta soltarlo y guarda solo si algo cambió. */
  function seguirPuntero(elemento: HTMLElement, pointerId: number, alMover: (e: globalThis.PointerEvent) => void) {
    const antes = JSON.stringify(aCambios(vigentes.current));
    elemento.setPointerCapture(pointerId);
    const seguir = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointerId) alMover(e);
    };
    const terminar = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      elemento.removeEventListener("pointermove", seguir);
      elemento.removeEventListener("lostpointercapture", terminar);
      setArrastrado(null);
      if (JSON.stringify(aCambios(vigentes.current)) !== antes) guardarDisposicion();
    };
    elemento.addEventListener("pointermove", seguir);
    elemento.addEventListener("lostpointercapture", terminar);
  }

  function iniciarArrastre(e: PointerEvent, id: string) {
    if (e.button !== 0 || !grilla.current) return;
    e.preventDefault();
    setArrastrado(id);
    let ultimo: string | null = null;
    // La captura va en la grilla: la tarjeta cambia de lugar en el DOM mientras se arrastra.
    seguirPuntero(grilla.current, e.pointerId, (ev) => {
      const sobre = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-widget]")?.dataset
        .widget;
      if (!sobre || sobre === id) ultimo = null;
      else if (sobre !== ultimo) {
        ultimo = sobre;
        mover(id, sobre);
      }
    });
  }

  function iniciarRedimension(e: PointerEvent<HTMLElement>, item: Item) {
    if (e.button !== 0 || !grilla.current) return;
    e.preventDefault();
    e.stopPropagation();
    const caja = e.currentTarget.closest("[data-widget]")!.getBoundingClientRect();
    const anchoColumna = (grilla.current.clientWidth + SEPARACION) / COLS;
    const { clientX, clientY } = e;
    seguirPuntero(e.currentTarget, e.pointerId, (ev) => {
      redimensionar(
        item.id,
        Math.round((caja.width + ev.clientX - clientX + SEPARACION) / anchoColumna),
        Math.round((caja.height + ev.clientY - clientY + SEPARACION) / (ALTO_FILA + SEPARACION))
      );
    });
  }

  function conTeclado(e: KeyboardEvent, item: Item) {
    const paso = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!paso) return;
    e.preventDefault();
    if (e.shiftKey) {
      const horizontal = e.key === "ArrowLeft" || e.key === "ArrowRight";
      redimensionar(item.id, item.ancho + (horizontal ? paso : 0), item.alto + (horizontal ? 0 : paso));
    } else {
      const visibles = vigentes.current.filter((i) => i.visible);
      const vecino = visibles[visibles.findIndex((i) => i.id === item.id) + paso];
      if (!vecino) return;
      enfocar.current = item.id;
      mover(item.id, vecino.id);
    }
    guardarDisposicion();
  }

  useLayoutEffect(() => {
    if (!enfocar.current) return;
    grilla.current?.querySelector<HTMLElement>(`[data-widget="${enfocar.current}"] [role="button"]`)?.focus();
    enfocar.current = null;
  }, [items]);

  function ocultar(id: string) {
    actualizar(vigentes.current.map((i) => (i.id === id ? { ...i, visible: false } : i)));
    persistir([{ widget_id: id, visible: false }]);
  }

  function mostrar(id: string) {
    const item = vigentes.current.find((i) => i.id === id);
    if (!item) return;
    actualizar([...vigentes.current.filter((i) => i.id !== id), { ...item, visible: true }]);
    guardarDisposicion();
  }

  const ocultos = items.filter((i) => !i.visible);

  return (
    <div>
      <div className="flex items-center justify-end gap-3 mb-3">
        {editando && (
          <p className="text-xs text-muted-foreground">
            Arrastra para mover. Usa la esquina para cambiar el tamaño.
          </p>
        )}
        <button
          type="button"
          onClick={() => setEditando((v) => !v)}
          aria-pressed={editando}
          className="max-md:hidden rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
        >
          {editando ? "Listo" : "Editar"}
        </button>
      </div>

      <div ref={grilla} className={cn("wg-grid", arrastrado && "cursor-grabbing select-none")}>
        {items
          .filter((i) => i.visible)
          .map((item) => (
            <div
              key={item.id}
              data-widget={item.id}
              className={cn("wg-tile", arrastrado === item.id && "wg-tile-arrastrado")}
              style={
                {
                  "--wg-cols": item.ancho,
                  "--wg-alto": `${item.alto * ALTO_FILA + (item.alto - 1) * SEPARACION}px`,
                } as CSSProperties
              }
            >
              <div className="wg-contenido" inert={editando}>
                {item.node}
              </div>

              {editando && (
                <>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Mover ${item.titulo}. Flechas para mover, Shift y flechas para cambiar el tamaño.`}
                    onPointerDown={(e) => iniciarArrastre(e, item.id)}
                    onKeyDown={(e) => conTeclado(e, item)}
                    className={cn(
                      "absolute inset-0 rounded-3xl ring-2 ring-inset ring-primary/30 touch-none",
                      arrastrado ? "cursor-grabbing" : "cursor-grab"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => ocultar(item.id)}
                    aria-label={`Ocultar ${item.titulo}`}
                    className="absolute -top-1.5 -left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span
                    aria-hidden
                    onPointerDown={(e) => iniciarRedimension(e, item)}
                    className="absolute bottom-1.5 right-1.5 h-5 w-5 cursor-nwse-resize touch-none rounded-br-2xl border-b-[3px] border-r-[3px] border-primary max-md:hidden"
                  />
                </>
              )}
            </div>
          ))}
      </div>

      {editando && ocultos.length > 0 && (
        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-sm font-medium text-foreground mb-2">Widgets ocultos</p>
          <div className="flex flex-wrap gap-2">
            {ocultos.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => mostrar(w.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/70"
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
