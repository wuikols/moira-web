"use client";

import { useRouter } from "next/navigation";
import { Briefcase } from "lucide-react";
import DataTable, { type ColumnaDef, type FiltroDef } from "./DataTable";
import type { Proyecto, ProyectoEstado } from "@/types";

const ESTADO_LABELS: Record<ProyectoEstado, string> = {
  planificacion: "Planificación",
  en_curso: "En curso",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
};

const ESTADO_COLORS: Record<ProyectoEstado, string> = {
  planificacion: "bg-accent/15 text-accent",
  en_curso: "bg-primary/15 text-primary",
  finalizado: "bg-success/15 text-success",
  cancelado: "bg-muted text-muted-foreground",
};

type ProyectoConProductor = Proyecto & { productor?: { nombre_completo: string } | null };

export default function ProyectosTable({ proyectos }: { proyectos: ProyectoConProductor[] }) {
  const router = useRouter();

  const columnas: ColumnaDef<ProyectoConProductor>[] = [
    {
      clave: "nombre",
      titulo: "Proyecto",
      valor: (p) => `${p.nombre} ${p.tipo_evento}`,
      ordenable: true,
      render: (p) => (
        <div>
          <span className="font-medium text-foreground">{p.nombre}</span>
          <p className="text-xs text-muted-foreground capitalize">{p.tipo_evento}</p>
        </div>
      ),
    },
    {
      clave: "fecha",
      titulo: "Fecha evento",
      valor: (p) => p.fecha_evento,
      ordenable: true,
      render: (p) => <span className="text-muted-foreground">{p.fecha_evento}</span>,
    },
    {
      clave: "productor",
      titulo: "Productor",
      valor: (p) => p.productor?.nombre_completo ?? "Sin asignar",
      ordenable: true,
      ocultarEnMovil: true,
      render: (p) => (
        <span className="text-muted-foreground">{p.productor?.nombre_completo ?? "Sin asignar"}</span>
      ),
    },
    {
      clave: "estado",
      titulo: "Estado",
      valor: (p) => ESTADO_LABELS[p.estado],
      render: (p) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLORS[p.estado]}`}
        >
          {ESTADO_LABELS[p.estado]}
        </span>
      ),
    },
  ];

  const filtro: FiltroDef<ProyectoConProductor> = {
    titulo: "Estado",
    opciones: (Object.keys(ESTADO_LABELS) as ProyectoEstado[]).map((e) => ({
      valor: e,
      label: ESTADO_LABELS[e],
    })),
    aplicar: (p, valor) => p.estado === valor,
  };

  return (
    <DataTable
      filas={proyectos}
      columnas={columnas}
      filtro={filtro}
      onFilaClick={(p) => router.push(`/admin/proyectos/${p.id}`)}
      vacio={
        <div className="flex flex-col items-center gap-3">
          <Briefcase className="h-8 w-8" />
          <p>Aún no hay proyectos. Se crean automáticamente cuando un cliente firma su contrato.</p>
        </div>
      }
    />
  );
}
