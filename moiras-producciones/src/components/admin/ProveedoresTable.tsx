"use client";

import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import DataTable, { type ColumnaDef, type FiltroDef } from "./DataTable";
import { estadoVencimiento } from "@/lib/utils";
import { PROVEEDOR_TIPOS, PROVEEDOR_TIPO_LABEL, type Proveedor, type ProveedorDocumento } from "@/types";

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

function peorEstado(documentos: ProveedorDocumento[]): string {
  if (documentos.length === 0) return "sin_fecha";
  const estados = documentos.map((d) => estadoVencimiento(d.fecha_vencimiento));
  if (estados.includes("vencido")) return "vencido";
  if (estados.includes("por_vencer")) return "por_vencer";
  if (estados.includes("sin_fecha") && !estados.includes("vigente")) return "sin_fecha";
  return "vigente";
}

export default function ProveedoresTable({ proveedores }: { proveedores: Proveedor[] }) {
  const router = useRouter();

  const columnas: ColumnaDef<Proveedor>[] = [
    {
      clave: "nombre",
      titulo: "Proveedor",
      valor: (p) => `${p.nombre} ${p.rubro ?? ""}`,
      ordenable: true,
      render: (p) => (
        <div>
          <span className="font-medium text-foreground">{p.nombre}</span>
          <p className="text-xs text-muted-foreground">{p.rubro || "—"}</p>
        </div>
      ),
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      valor: (p) => (p.tipo ? PROVEEDOR_TIPO_LABEL[p.tipo] : "Sin categorizar"),
      render: (p) => (
        <span
          className={
            p.tipo
              ? "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary"
              : "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground"
          }
        >
          {p.tipo ? PROVEEDOR_TIPO_LABEL[p.tipo] : "Sin categorizar"}
        </span>
      ),
    },
    {
      clave: "contacto",
      titulo: "Contacto",
      valor: (p) => `${p.contacto_nombre ?? ""} ${p.email ?? ""} ${(p.telefonos ?? []).join(" ")}`,
      ocultarEnMovil: true,
      render: (p) => (
        <span className="text-muted-foreground">{p.contacto_nombre || p.email || "—"}</span>
      ),
    },
    {
      clave: "documentos",
      titulo: "Documentos",
      valor: (p) => BADGE_LABELS[peorEstado(p.proveedor_documentos ?? [])],
      render: (p) => {
        const estado = peorEstado(p.proveedor_documentos ?? []);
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

  const filtroDocumentos: FiltroDef<Proveedor> = {
    titulo: "Documentos",
    opciones: [
      { valor: "vencido", label: "Con documento vencido" },
      { valor: "por_vencer", label: "Por vencer" },
      { valor: "vigente", label: "Vigentes" },
      { valor: "sin_fecha", label: "Sin documentos" },
    ],
    aplicar: (p, valor) => peorEstado(p.proveedor_documentos ?? []) === valor,
  };

  const filtroTipo: FiltroDef<Proveedor> = {
    titulo: "Tipo",
    variante: "select",
    opciones: [
      ...PROVEEDOR_TIPOS.map((t) => ({ valor: t, label: PROVEEDOR_TIPO_LABEL[t] })),
      { valor: "sin_categorizar", label: "Sin categorizar" },
    ],
    aplicar: (p, valor) => (valor === "sin_categorizar" ? !p.tipo : p.tipo === valor),
  };

  return (
    <DataTable
      filas={proveedores}
      columnas={columnas}
      filtros={[filtroTipo, filtroDocumentos]}
      onFilaClick={(p) => router.push(`/admin/proveedores/${p.id}`)}
      vacio={
        <div className="flex flex-col items-center gap-3">
          <Truck className="h-8 w-8" />
          <p>Aún no hay proveedores registrados.</p>
        </div>
      }
    />
  );
}
