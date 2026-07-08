"use client";

import { useRouter } from "next/navigation";
import { Package, AlertTriangle } from "lucide-react";
import DataTable, { type ColumnaDef, type FiltroDef } from "./DataTable";
import type { BodegaItem } from "@/types";

interface FilaBodega extends BodegaItem {
  reservado: number;
  disponible: number;
  stockBajo: boolean;
}

export default function BodegaTable({
  items,
  reservadoPorItem,
}: {
  items: BodegaItem[];
  reservadoPorItem: Record<string, number>;
}) {
  const router = useRouter();

  const filas: FilaBodega[] = items.map((item) => {
    const reservado = reservadoPorItem[item.id] ?? 0;
    const disponible = item.stock_total - reservado;
    return { ...item, reservado, disponible, stockBajo: disponible < item.stock_minimo };
  });

  const columnas: ColumnaDef<FilaBodega>[] = [
    {
      clave: "nombre",
      titulo: "Ítem",
      valor: (i) => `${i.nombre} ${i.sku ?? ""} ${i.categoria ?? ""}`,
      ordenable: true,
      render: (i) => (
        <div className="flex items-center gap-2">
          <div>
            <span className="font-medium text-foreground">{i.nombre}</span>
            <p className="text-xs text-muted-foreground">
              {i.categoria || "—"} {i.sku ? `· SKU ${i.sku}` : ""}
            </p>
          </div>
          {!i.activo && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground">
              Inactivo
            </span>
          )}
        </div>
      ),
    },
    {
      clave: "tipo",
      titulo: "Tipo",
      valor: (i) => i.tipo,
      ocultarEnMovil: true,
      render: (i) => (
        <span className="capitalize text-muted-foreground">{i.tipo}</span>
      ),
    },
    {
      clave: "reservado",
      titulo: "Reservado",
      valor: (i) => i.reservado,
      ordenable: true,
      ocultarEnMovil: true,
      render: (i) => <span className="text-muted-foreground">{i.reservado}</span>,
    },
    {
      clave: "disponible",
      titulo: "Disponible",
      valor: (i) => i.disponible,
      ordenable: true,
      render: (i) => (
        <div className="flex items-center gap-1.5">
          <span className={i.stockBajo ? "font-semibold text-destructive" : "font-medium text-foreground"}>
            {i.disponible}
          </span>
          <span className="text-xs text-muted-foreground">/ {i.stock_total}</span>
          {i.stockBajo && <AlertTriangle className="h-3.5 w-3.5 text-destructive" />}
        </div>
      ),
    },
  ];

  const filtro: FiltroDef<FilaBodega> = {
    titulo: "Estado",
    opciones: [
      { valor: "stock_bajo", label: "Stock bajo" },
      { valor: "activo", label: "Tipo: activo" },
      { valor: "consumible", label: "Tipo: consumible" },
      { valor: "inactivo", label: "Inactivos" },
    ],
    aplicar: (i, valor) => {
      if (valor === "stock_bajo") return i.stockBajo;
      if (valor === "inactivo") return !i.activo;
      return i.tipo === valor;
    },
  };

  return (
    <DataTable
      filas={filas}
      columnas={columnas}
      filtro={filtro}
      onFilaClick={(i) => router.push(`/admin/bodega/${i.id}`)}
      vacio={
        <div className="flex flex-col items-center gap-3">
          <Package className="h-8 w-8" />
          <p>Aún no hay ítems en la bodega.</p>
        </div>
      }
    />
  );
}
