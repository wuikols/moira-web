"use client";

import { Cell, Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";
import type { EventoTipo } from "@/types";

export interface SolicitudPorTipo {
  tipo: EventoTipo;
  cantidad: number;
}

const COLORES: Record<EventoTipo, string> = {
  boda: "var(--primary)",
  corporativo: "var(--secondary)",
  cumpleanos: "var(--accent)",
  graduacion: "var(--success)",
  otro: "var(--muted-foreground)",
};

const chartConfig = Object.fromEntries(
  Object.entries(TIPO_EVENTO_LABEL).map(([tipo, label]) => [
    tipo,
    { label, color: COLORES[tipo as EventoTipo] },
  ])
) satisfies ChartConfig;

export default function GraficoSolicitudesPorTipo({ datos }: { datos: SolicitudPorTipo[] }) {
  const conDatos = datos.filter((d) => d.cantidad > 0);

  if (conDatos.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[120px] text-sm text-muted-foreground">
        Aún no hay solicitudes registradas.
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-full w-full min-h-[120px]">
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Pie data={conDatos} dataKey="cantidad" nameKey="tipo" innerRadius={45} outerRadius={75} strokeWidth={2}>
          {conDatos.map((d) => (
            <Cell key={d.tipo} fill={COLORES[d.tipo]} />
          ))}
        </Pie>
        <ChartLegend content={<ChartLegendContent nameKey="tipo" />} />
      </PieChart>
    </ChartContainer>
  );
}
