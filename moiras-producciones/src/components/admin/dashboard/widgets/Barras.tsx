import { cn } from "@/lib/utils";

export interface Barra {
  etiqueta: string;
  valor: number;
}

/** Barras verticales que ocupan todo el alto disponible. La última (el período
 *  actual) va destacada; etiquetas y valores aparecen según el tamaño del widget. */
export default function Barras({
  datos,
  formato = String,
  className,
}: {
  datos: Barra[];
  formato?: (valor: number) => string;
  className?: string;
}) {
  const maximo = Math.max(1, ...datos.map((d) => d.valor));
  return (
    <div className={cn("flex-1 min-h-0 items-stretch gap-[3%]", className ?? "flex")}>
      {datos.map((d, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center" title={`${d.etiqueta}: ${formato(d.valor)}`}>
          <span className="wg-valor text-xs text-muted-foreground tabular-nums">{formato(d.valor)}</span>
          <div className="flex w-full flex-1 min-h-0 items-end">
            <div
              className={cn("w-full rounded-t-md", i === datos.length - 1 ? "bg-primary" : "bg-primary/25")}
              style={{ height: `${(d.valor / maximo) * 100}%` }}
            />
          </div>
          <span className="wg-eje mt-1 text-xs text-muted-foreground">{d.etiqueta}</span>
        </div>
      ))}
      <ul className="sr-only">
        {datos.map((d, i) => (
          <li key={i}>
            {d.etiqueta}: {formato(d.valor)}
          </li>
        ))}
      </ul>
    </div>
  );
}
