"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Stage, Layer, Rect, Text as KonvaText, Transformer, Group } from "react-konva";
import type Konva from "konva";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Trash2 } from "lucide-react";
import type { PlanoElemento, PlanoElementoTipo } from "@/types";

const PX_POR_METRO = 50;

const PALETA: { tipo: PlanoElementoTipo; label: string; color: string; anchoM: number; altoM: number }[] = [
  { tipo: "mesa_redonda", label: "Mesa redonda", color: "#00A8BF", anchoM: 1.5, altoM: 1.5 },
  { tipo: "mesa_rectangular", label: "Mesa rectangular", color: "#00A8BF", anchoM: 2, altoM: 1 },
  { tipo: "escenario", label: "Escenario", color: "#FF6A00", anchoM: 4, altoM: 2 },
  { tipo: "pista_baile", label: "Pista de baile", color: "#FFB000", anchoM: 5, altoM: 5 },
  { tipo: "barra", label: "Barra", color: "#16A34A", anchoM: 3, altoM: 1 },
  { tipo: "dj", label: "DJ", color: "#7C3AED", anchoM: 1.5, altoM: 1 },
  { tipo: "entrada", label: "Entrada", color: "#64748B", anchoM: 1.5, altoM: 0.3 },
  { tipo: "muro_led", label: "Muro LED", color: "#DC2626", anchoM: 2, altoM: 1 },
  { tipo: "otro", label: "Otro", color: "#94A3B8", anchoM: 1, altoM: 1 },
];

function nuevoId() {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function corners(el: PlanoElemento): { x: number; y: number }[] {
  const rad = (el.rotacion * Math.PI) / 180;
  const hw = el.ancho / 2;
  const hh = el.alto / 2;
  const puntos = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
  return puntos.map((p) => ({
    x: el.x + p.x * Math.cos(rad) - p.y * Math.sin(rad),
    y: el.y + p.x * Math.sin(rad) + p.y * Math.cos(rad),
  }));
}

function fueraDelSalon(el: PlanoElemento, anchoSalon: number, largoSalon: number): boolean {
  return corners(el).some((p) => p.x < 0 || p.x > anchoSalon || p.y < 0 || p.y > largoSalon);
}

function seSuperponen(a: PlanoElemento, b: PlanoElemento): boolean {
  const aMinX = a.x - a.ancho / 2;
  const aMaxX = a.x + a.ancho / 2;
  const aMinY = a.y - a.alto / 2;
  const aMaxY = a.y + a.alto / 2;
  const bMinX = b.x - b.ancho / 2;
  const bMaxX = b.x + b.ancho / 2;
  const bMinY = b.y - b.alto / 2;
  const bMaxY = b.y + b.alto / 2;
  return aMinX < bMaxX && aMaxX > bMinX && aMinY < bMaxY && aMaxY > bMinY;
}

export default function FichaTecnicaPlanoEditor({
  fichaTecnicaId,
  anchoSalonInicial,
  largoSalonInicial,
  elementosIniciales,
  planoExportadoUrl,
  puedeEditar,
}: {
  fichaTecnicaId: string;
  anchoSalonInicial?: number;
  largoSalonInicial?: number;
  elementosIniciales: PlanoElemento[];
  planoExportadoUrl?: string | null;
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [anchoSalon, setAnchoSalon] = useState(String(anchoSalonInicial ?? ""));
  const [largoSalon, setLargoSalon] = useState(String(largoSalonInicial ?? ""));
  const [guardandoSalon, setGuardandoSalon] = useState(false);
  const [elementos, setElementos] = useState<PlanoElemento[]>(elementosIniciales);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [exportando, setExportando] = useState(false);

  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const nodeRefs = useRef<Record<string, Konva.Group | null>>({});

  const anchoM = Number(anchoSalon) || 0;
  const largoM = Number(largoSalon) || 0;
  const salonListo = anchoM > 0 && largoM > 0;

  useEffect(() => {
    if (!trRef.current) return;
    const nodo = seleccionadoId ? nodeRefs.current[seleccionadoId] : null;
    trRef.current.nodes(nodo ? [nodo] : []);
    trRef.current.getLayer()?.batchDraw();
  }, [seleccionadoId, elementos.length]);

  async function guardarSalon() {
    if (!anchoM || !largoM) {
      sileo.error({ title: "Ingresa ancho y largo del salón" });
      return;
    }
    setGuardandoSalon(true);
    try {
      const res = await fetch(`/api/admin/fichas-tecnicas/${fichaTecnicaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ancho_salon_m: anchoM, largo_salon_m: largoM }),
      });
      if (!res.ok) throw new Error();
      sileo.success({ title: "Dimensiones del salón guardadas" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudieron guardar las dimensiones" });
    } finally {
      setGuardandoSalon(false);
    }
  }

  function agregarElemento(tipo: PlanoElementoTipo) {
    const meta = PALETA.find((p) => p.tipo === tipo)!;
    const nuevo: PlanoElemento = {
      id: nuevoId(),
      tipo,
      x: anchoM / 2,
      y: largoM / 2,
      ancho: meta.anchoM,
      alto: meta.altoM,
      rotacion: 0,
      ...(tipo === "muro_led"
        ? { propiedades: { moduloAnchoMm: 500, moduloAltoMm: 500, columnas: 4, filas: 2 } }
        : {}),
    };
    setElementos((prev) => [...prev, nuevo]);
    setSeleccionadoId(nuevo.id);
  }

  function actualizarElemento(id: string, cambios: Partial<PlanoElemento>) {
    setElementos((prev) => prev.map((el) => (el.id === id ? { ...el, ...cambios } : el)));
  }

  function eliminarElemento(id: string) {
    setElementos((prev) => prev.filter((el) => el.id !== id));
    if (seleccionadoId === id) setSeleccionadoId(null);
  }

  function actualizarMuroLed(id: string, campo: "moduloAnchoMm" | "moduloAltoMm" | "columnas" | "filas", valor: number) {
    setElementos((prev) =>
      prev.map((el) => {
        if (el.id !== id || el.tipo !== "muro_led" || !el.propiedades) return el;
        const propiedades = { ...el.propiedades, [campo]: valor };
        const ancho = (propiedades.moduloAnchoMm * propiedades.columnas) / 1000;
        const alto = (propiedades.moduloAltoMm * propiedades.filas) / 1000;
        return { ...el, propiedades, ancho, alto };
      })
    );
  }

  async function guardarPlano() {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/fichas-tecnicas/${fichaTecnicaId}/plano`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ elementos }),
      });
      if (!res.ok) throw new Error();
      sileo.success({ title: "Plano guardado" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar el plano" });
    } finally {
      setGuardando(false);
    }
  }

  async function exportarPng() {
    if (!stageRef.current) return;
    setExportando(true);
    setSeleccionadoId(null);
    try {
      await new Promise((r) => setTimeout(r, 50)); // deja que el Transformer se oculte antes de exportar
      const dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
      const res = await fetch(`/api/admin/fichas-tecnicas/${fichaTecnicaId}/plano/exportar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl }),
      });
      if (!res.ok) throw new Error();
      sileo.success({ title: "Plano exportado — ya se puede ver en el PDF" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo exportar el plano" });
    } finally {
      setExportando(false);
    }
  }

  const seleccionado = elementos.find((el) => el.id === seleccionadoId) ?? null;

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Plano del salón</h2>
        {planoExportadoUrl && (
          <a href={planoExportadoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
            Ver último plano exportado
          </a>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="ancho-salon">Ancho del salón (m)</Label>
          <Input
            id="ancho-salon"
            type="number"
            step="0.1"
            value={anchoSalon}
            onChange={(e) => setAnchoSalon(e.target.value)}
            disabled={!puedeEditar}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="largo-salon">Largo del salón (m)</Label>
          <Input
            id="largo-salon"
            type="number"
            step="0.1"
            value={largoSalon}
            onChange={(e) => setLargoSalon(e.target.value)}
            disabled={!puedeEditar}
          />
        </div>
      </div>
      {puedeEditar && (
        <Button variant="outline" size="sm" onClick={guardarSalon} disabled={guardandoSalon} className="w-fit">
          {guardandoSalon ? "Guardando..." : "Guardar dimensiones"}
        </Button>
      )}

      {!salonListo ? (
        <p className="text-sm text-muted-foreground">Ingresa el ancho y largo del salón para habilitar el editor.</p>
      ) : (
        <>
          {puedeEditar && (
            <div className="flex flex-wrap gap-1.5">
              {PALETA.map((p) => (
                <Button key={p.tipo} type="button" variant="outline" size="sm" onClick={() => agregarElemento(p.tipo)}>
                  + {p.label}
                </Button>
              ))}
            </div>
          )}

          <div className="flex gap-4 flex-col lg:flex-row">
            <div className="border border-border rounded-lg overflow-auto max-w-full" style={{ maxHeight: 600 }}>
              <Stage
                ref={stageRef}
                width={anchoM * PX_POR_METRO}
                height={largoM * PX_POR_METRO}
                onMouseDown={(e) => {
                  if (e.target === e.target.getStage()) setSeleccionadoId(null);
                }}
              >
                <Layer>
                  <Rect
                    x={0}
                    y={0}
                    width={anchoM * PX_POR_METRO}
                    height={largoM * PX_POR_METRO}
                    fill="#F8F9FA"
                    stroke="#94A3B8"
                    strokeWidth={2}
                  />
                  {elementos.map((el) => {
                    const meta = PALETA.find((p) => p.tipo === el.tipo)!;
                    const fuera = fueraDelSalon(el, anchoM, largoM);
                    const superpuesto = elementos.some((otro) => otro.id !== el.id && seSuperponen(el, otro));
                    const conflicto = fuera || superpuesto;
                    return (
                      <Group
                        key={el.id}
                        ref={(node) => {
                          nodeRefs.current[el.id] = node;
                        }}
                        x={el.x * PX_POR_METRO}
                        y={el.y * PX_POR_METRO}
                        rotation={el.rotacion}
                        draggable={puedeEditar}
                        onClick={() => setSeleccionadoId(el.id)}
                        onTap={() => setSeleccionadoId(el.id)}
                        onDragEnd={(e) => {
                          actualizarElemento(el.id, {
                            x: e.target.x() / PX_POR_METRO,
                            y: e.target.y() / PX_POR_METRO,
                          });
                        }}
                        onTransformEnd={(e) => {
                          const node = e.target;
                          const scaleX = node.scaleX();
                          const scaleY = node.scaleY();
                          node.scaleX(1);
                          node.scaleY(1);
                          actualizarElemento(el.id, {
                            x: node.x() / PX_POR_METRO,
                            y: node.y() / PX_POR_METRO,
                            rotacion: Math.round(node.rotation()),
                            ancho: el.tipo === "muro_led" ? el.ancho : Math.max(0.2, (el.ancho * scaleX)),
                            alto: el.tipo === "muro_led" ? el.alto : Math.max(0.2, (el.alto * scaleY)),
                          });
                        }}
                      >
                        <Rect
                          x={(-el.ancho * PX_POR_METRO) / 2}
                          y={(-el.alto * PX_POR_METRO) / 2}
                          width={el.ancho * PX_POR_METRO}
                          height={el.alto * PX_POR_METRO}
                          fill={meta.color}
                          opacity={seleccionadoId === el.id ? 0.9 : 0.7}
                          stroke={conflicto ? "#DC2626" : seleccionadoId === el.id ? "#111" : undefined}
                          strokeWidth={conflicto ? 3 : 1.5}
                        />
                        <KonvaText
                          x={(-el.ancho * PX_POR_METRO) / 2}
                          y={-6}
                          width={el.ancho * PX_POR_METRO}
                          text={el.etiqueta || meta.label}
                          fontSize={12}
                          fill="#111"
                          align="center"
                        />
                      </Group>
                    );
                  })}
                  {puedeEditar && (
                    <Transformer
                      ref={trRef}
                      rotateEnabled
                      resizeEnabled={seleccionado?.tipo !== "muro_led"}
                      boundBoxFunc={(oldBox, newBox) =>
                        newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
                      }
                    />
                  )}
                </Layer>
              </Stage>
            </div>

            <div className="w-full lg:w-64 flex flex-col gap-3">
              {seleccionado ? (
                <div className="border border-border rounded-lg p-3 flex flex-col gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {PALETA.find((p) => p.tipo === seleccionado.tipo)?.label}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="etiqueta-elemento">Etiqueta</Label>
                    <Input
                      id="etiqueta-elemento"
                      value={seleccionado.etiqueta ?? ""}
                      onChange={(e) => actualizarElemento(seleccionado.id, { etiqueta: e.target.value })}
                      disabled={!puedeEditar}
                    />
                  </div>

                  {seleccionado.tipo === "muro_led" && seleccionado.propiedades && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs">Módulo ancho (mm)</Label>
                          <Input
                            type="number"
                            value={seleccionado.propiedades.moduloAnchoMm}
                            onChange={(e) => actualizarMuroLed(seleccionado.id, "moduloAnchoMm", Number(e.target.value) || 0)}
                            disabled={!puedeEditar}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs">Módulo alto (mm)</Label>
                          <Input
                            type="number"
                            value={seleccionado.propiedades.moduloAltoMm}
                            onChange={(e) => actualizarMuroLed(seleccionado.id, "moduloAltoMm", Number(e.target.value) || 0)}
                            disabled={!puedeEditar}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs">Columnas</Label>
                          <Input
                            type="number"
                            value={seleccionado.propiedades.columnas}
                            onChange={(e) => actualizarMuroLed(seleccionado.id, "columnas", Number(e.target.value) || 1)}
                            disabled={!puedeEditar}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label className="text-xs">Filas</Label>
                          <Input
                            type="number"
                            value={seleccionado.propiedades.filas}
                            onChange={(e) => actualizarMuroLed(seleccionado.id, "filas", Number(e.target.value) || 1)}
                            disabled={!puedeEditar}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Tamaño físico: {seleccionado.ancho.toFixed(2)} m × {seleccionado.alto.toFixed(2)} m
                      </p>
                    </>
                  )}

                  {(fueraDelSalon(seleccionado, anchoM, largoM) ||
                    elementos.some((o) => o.id !== seleccionado.id && seSuperponen(seleccionado, o))) && (
                    <p className="text-xs text-destructive">
                      ⚠ Fuera del salón o superpuesto con otro elemento — solo aviso, se puede guardar igual.
                    </p>
                  )}

                  {puedeEditar && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => eliminarElemento(seleccionado.id)}
                      className="text-destructive hover:text-destructive gap-1.5 w-fit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quitar del plano
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Click en un elemento del plano para editarlo.</p>
              )}
            </div>
          </div>

          {puedeEditar && (
            <div className="flex gap-2">
              <Button onClick={guardarPlano} disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar plano"}
              </Button>
              <Button variant="outline" onClick={exportarPng} disabled={exportando}>
                {exportando ? "Exportando..." : "Exportar imagen para el PDF"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
