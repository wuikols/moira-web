"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { FileText, GripVertical } from "lucide-react";
import DataTable, { type ColumnaDef, type FiltroDef } from "./DataTable";
import { formatDate, formatFolio, cn } from "@/lib/utils";
import type { Cotizacion, CotizacionEstado } from "@/types";

const ESTADO_LABELS: Record<CotizacionEstado, string> = {
  nueva: "Nueva",
  en_revision: "En revisión",
  cotizacion_enviada: "Cotización enviada",
  ganada: "Ganada",
  perdida: "Perdida",
};

const ESTADO_COLORS: Record<CotizacionEstado, string> = {
  nueva: "bg-accent/15 text-accent",
  en_revision: "bg-secondary/20 text-secondary",
  cotizacion_enviada: "bg-primary/15 text-primary",
  ganada: "bg-success/15 text-success",
  perdida: "bg-muted text-muted-foreground",
};

const PIPELINE: CotizacionEstado[] = [
  "nueva",
  "en_revision",
  "cotizacion_enviada",
  "ganada",
  "perdida",
];

function TarjetaKanban({ cotizacion, arrastrando }: { cotizacion: Cotizacion; arrastrando?: boolean }) {
  return (
    <div
      className={cn(
        "p-3 bg-card rounded-lg border border-border text-xs select-none",
        arrastrando ? "shadow-lg ring-2 ring-primary/40 rotate-2" : "hover:border-primary/30 hover:shadow-sm transition-all"
      )}
    >
      <div className="flex items-start gap-1.5">
        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <p className="font-semibold text-foreground line-clamp-1">
            {cotizacion.nombre_cliente}
            {cotizacion.nombre_pareja && ` & ${cotizacion.nombre_pareja}`}
          </p>
          <p className="text-muted-foreground">{formatFolio(cotizacion.folio)}</p>
          <p className="text-muted-foreground capitalize">{cotizacion.tipo_evento}</p>
          <p className="text-muted-foreground">{cotizacion.fecha_evento}</p>
        </div>
      </div>
    </div>
  );
}

function TarjetaArrastrable({
  cotizacion,
  onClick,
}: {
  cotizacion: Cotizacion;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: cotizacion.id,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onClick}
      className={cn("cursor-grab active:cursor-grabbing", isDragging && "opacity-30")}
    >
      <TarjetaKanban cotizacion={cotizacion} />
    </div>
  );
}

function ColumnaKanban({
  estado,
  cotizaciones,
  onCardClick,
}: {
  estado: CotizacionEstado;
  cotizaciones: Cotizacion[];
  onCardClick: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: estado });

  return (
    <div className="flex flex-col gap-1 min-w-[190px]">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {ESTADO_LABELS[estado]}
        </span>
        <span className="text-xs font-bold text-foreground">{cotizaciones.length}</span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex flex-col gap-2 rounded-lg p-1 -m-1 min-h-24 transition-colors",
          isOver && "bg-primary/5 ring-2 ring-primary/30"
        )}
      >
        {cotizaciones.map((c) => (
          <TarjetaArrastrable key={c.id} cotizacion={c} onClick={() => onCardClick(c.id)} />
        ))}
      </div>
    </div>
  );
}

export default function CotizacionesBoard({
  cotizacionesIniciales,
}: {
  cotizacionesIniciales: Cotizacion[];
}) {
  const router = useRouter();
  const [cotizaciones, setCotizaciones] = useState(cotizacionesIniciales);
  const [activa, setActiva] = useState<Cotizacion | null>(null);

  useEffect(() => setCotizaciones(cotizacionesIniciales), [cotizacionesIniciales]);

  // distance:8 permite que un clic simple siga navegando al detalle — solo
  // tras mover 8px el puntero se considera arrastre.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  function onDragStart(event: DragStartEvent) {
    setActiva(cotizaciones.find((c) => c.id === event.active.id) ?? null);
  }

  async function onDragEnd(event: DragEndEvent) {
    setActiva(null);
    const { active, over } = event;
    if (!over) return;

    const nuevoEstado = over.id as CotizacionEstado;
    const cotizacion = cotizaciones.find((c) => c.id === active.id);
    if (!cotizacion || cotizacion.estado === nuevoEstado) return;

    const estadoAnterior = cotizacion.estado;
    setCotizaciones((prev) =>
      prev.map((c) => (c.id === cotizacion.id ? { ...c, estado: nuevoEstado } : c))
    );

    try {
      const res = await fetch(`/api/cotizaciones/${cotizacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado: nuevoEstado }),
      });
      if (!res.ok) throw new Error();
      sileo.success({
        title: `Movida a "${ESTADO_LABELS[nuevoEstado]}"`,
        description: cotizacion.nombre_cliente,
      });
      router.refresh();
    } catch {
      setCotizaciones((prev) =>
        prev.map((c) => (c.id === cotizacion.id ? { ...c, estado: estadoAnterior } : c))
      );
      sileo.error({ title: "No se pudo mover la cotización" });
    }
  }

  const columnas: ColumnaDef<Cotizacion>[] = [
    {
      clave: "cliente",
      titulo: "Cliente",
      valor: (c) => `${c.nombre_cliente} ${c.nombre_pareja ?? ""} ${c.email} ${formatFolio(c.folio)}`,
      ordenable: true,
      render: (c) => (
        <div>
          <span className="font-medium text-foreground">
            {c.nombre_cliente}
            {c.nombre_pareja && ` & ${c.nombre_pareja}`}
          </span>
          <p className="text-xs text-muted-foreground">
            {formatFolio(c.folio)} · {c.email}
          </p>
        </div>
      ),
    },
    {
      clave: "evento",
      titulo: "Evento",
      valor: (c) => c.tipo_evento,
      ordenable: true,
      render: (c) => <span className="capitalize">{c.tipo_evento}</span>,
    },
    {
      clave: "fecha_evento",
      titulo: "Fecha evento",
      valor: (c) => c.fecha_evento,
      ordenable: true,
      ocultarEnMovil: true,
    },
    {
      clave: "creado",
      titulo: "Creado",
      valor: (c) => c.created_at,
      ordenable: true,
      ocultarEnMovil: true,
      render: (c) => <span className="text-muted-foreground">{formatDate(c.created_at)}</span>,
    },
    {
      clave: "estado",
      titulo: "Estado",
      valor: (c) => ESTADO_LABELS[c.estado],
      render: (c) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[c.estado]}`}
        >
          {ESTADO_LABELS[c.estado]}
        </span>
      ),
    },
  ];

  const filtro: FiltroDef<Cotizacion> = {
    titulo: "Estado",
    opciones: PIPELINE.map((e) => ({ valor: e, label: ESTADO_LABELS[e] })),
    aplicar: (c, valor) => c.estado === valor,
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Kanban arrastrable */}
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto overflow-y-hidden">
          {PIPELINE.map((estado) => (
            <ColumnaKanban
              key={estado}
              estado={estado}
              cotizaciones={cotizaciones.filter((c) => c.estado === estado)}
              onCardClick={(id) => router.push(`/admin/cotizaciones/${id}`)}
            />
          ))}
        </div>
        <DragOverlay>
          {activa && <TarjetaKanban cotizacion={activa} arrastrando />}
        </DragOverlay>
      </DndContext>

      {/* Tabla con búsqueda/filtros/orden/paginación */}
      <DataTable
        filas={cotizaciones}
        columnas={columnas}
        filtro={filtro}
        onFilaClick={(c) => router.push(`/admin/cotizaciones/${c.id}`)}
        vacio={
          <div className="flex flex-col items-center gap-3">
            <FileText className="h-8 w-8" />
            <p>Aún no hay cotizaciones. Aparecerán aquí cuando clientes completen el formulario.</p>
          </div>
        }
      />
    </div>
  );
}
