"use client";

import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCLP } from "@/lib/utils";

export interface IngresoMes {
  mes: string; // "2026-01"
  monto: number;
}

const chartConfig = {
  monto: { label: "Ingresos", color: "var(--primary)" },
} satisfies ChartConfig;

function labelMes(mes: string) {
  const [anio, mesNum] = mes.split("-");
  const fecha = new Date(Number(anio), Number(mesNum) - 1, 1);
  return fecha.toLocaleDateString("es-CL", { month: "short" });
}

export default function GraficoIngresosPorMes({ datos }: { datos: IngresoMes[] }) {
  if (datos.every((d) => d.monto === 0)) {
    return (
      <div className="flex items-center justify-center h-full min-h-[120px] text-sm text-muted-foreground">
        Aún no hay contratos firmados en este período.
      </div>
    );
  }

  return (
    <ChartContainer config={chartConfig} className="h-full w-full min-h-[120px]">
      <AreaChart data={datos} margin={{ left: 0, right: 12, top: 8 }}>
        <defs>
          <linearGradient id="fillIngresos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="mes"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={labelMes}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(value) => labelMes(String(value))}
              formatter={(value) => formatCLP(Number(value))}
            />
          }
        />
        <Area
          dataKey="monto"
          type="monotone"
          fill="url(#fillIngresos)"
          stroke="var(--primary)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
}
