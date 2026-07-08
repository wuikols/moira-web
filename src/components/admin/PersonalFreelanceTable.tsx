"use client";

import { useRouter } from "next/navigation";
import { Users2 } from "lucide-react";
import DataTable, { type ColumnaDef, type FiltroDef } from "./DataTable";
import { estadoVencimiento, formatCLP } from "@/lib/utils";
import type { PersonalFreelance, PersonalFreelanceDocumento } from "@/types";

const BADGE_ESTILOS: Record<string, string> = {
  vigente: "bg-success/15 text-success",
  por_vencer: "bg-secondary/20 text-secondary",
  vencido: "bg-destructive/15 text-destructive",
  sin_fecha: "bg-muted text-muted-foreground",
};

const BADGE_LABELS: Record<string, string> = {
  vigente: "Documentos vigentes",
  por_vencer: "Documento por vencer",
  vencido: "Documento vencido",
  sin_fecha: "Sin documentos",
};

function peorEstado(documentos: PersonalFreelanceDocumento[]): string {
  if (documentos.length === 0) return "sin_fecha";
  const estados = documentos.map((d) => estadoVencimiento(d.fecha_vencimiento));
  if (estados.includes("vencido")) return "vencido";
  if (estados.includes("por_vencer")) return "por_vencer";
  if (estados.includes("sin_fecha") && !estados.includes("vigente")) return "sin_fecha";
  return "vigente";
}

export default function PersonalFreelanceTable({ personal }: { personal: PersonalFreelance[] }) {
  const router = useRouter();

  const columnas: ColumnaDef<PersonalFreelance>[] = [
    {
      clave: "nombre",
      titulo: "Freelancer",
      valor: (p) => `${p.nombre} ${p.especialidad}`,
      ordenable: true,
      render: (p) => (
        <div>
          <span className="font-medium text-foreground">{p.nombre}</span>
          <p className="text-xs text-muted-foreground">{p.especialidad}</p>
        </div>
      ),
    },
    {
      clave: "contacto",
      titulo: "Contacto",
      valor: (p) => `${p.telefono ?? ""} ${p.email ?? ""}`,
      ocultarEnMovil: true,
      render: (p) => (
        <span className="text-muted-foreground">{p.telefono || p.email || "—"}</span>
      ),
    },
    {
      clave: "tarifa",
      titulo: "Tarifa ref.",
      valor: (p) => p.tarifa_referencia ?? 0,
      ordenable: true,
      ocultarEnMovil: true,
      render: (p) => (
        <span className="text-muted-foreground">
          {p.tarifa_referencia ? formatCLP(p.tarifa_referencia) : "—"}
        </span>
      ),
    },
    {
      clave: "documentos",
      titulo: "Documentos",
      valor: (p) => BADGE_LABELS[peorEstado(p.personal_freelance_documentos ?? [])],
      render: (p) => {
        const estado = peorEstado(p.personal_freelance_documentos ?? []);
        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${BADGE_ESTILOS[estado]}`}
          >
            {BADGE_LABELS[estado]}
          </span>
        );
      },
    },
  ];

  const filtro: FiltroDef<PersonalFreelance> = {
    titulo: "Documentos",
    opciones: [
      { valor: "vencido", label: "Con documento vencido" },
      { valor: "por_vencer", label: "Por vencer" },
      { valor: "vigente", label: "Vigentes" },
      { valor: "sin_fecha", label: "Sin documentos" },
    ],
    aplicar: (p, valor) => peorEstado(p.personal_freelance_documentos ?? []) === valor,
  };

  return (
    <DataTable
      filas={personal}
      columnas={columnas}
      filtro={filtro}
      onFilaClick={(p) => router.push(`/admin/personal/${p.id}`)}
      vacio={
        <div className="flex flex-col items-center gap-3">
          <Users2 className="h-8 w-8" />
          <p>Aún no hay personal freelance registrado.</p>
        </div>
      }
    />
  );
}
