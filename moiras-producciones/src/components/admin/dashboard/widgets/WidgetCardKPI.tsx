import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import Barras, { type Barra } from "./Barras";

export default function WidgetCardKPI({
  icon: Icon,
  value,
  label,
  href,
  colorClass = "bg-primary/10 text-primary",
  nota,
  alerta,
  historial,
  detalle,
}: {
  icon: LucideIcon;
  value: number | string;
  label: string;
  href: string;
  colorClass?: string;
  nota?: string;
  alerta?: string;
  /** Altas por mes — solo se pasa cuando la base tiene esa fecha. */
  historial?: Barra[];
  detalle?: { etiqueta: string; valor: string | number }[];
}) {
  return (
    <Link href={href} className="wg-caja flex h-full flex-col bg-card border border-border p-4 hover:bg-muted/40 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <p className="wg-titulo text-sm text-muted-foreground line-clamp-2">{label}</p>
        <span className={`wg-eje flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${colorClass}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="wg-cifra my-auto font-semibold leading-none tabular-nums text-foreground">{value}</p>
      {alerta ? (
        <p className="mt-1 text-xs text-destructive truncate">{alerta}</p>
      ) : (
        nota && <p className="wg-pista mt-1 text-xs text-muted-foreground truncate">{nota}</p>
      )}
      {historial && historial.some((h) => h.valor > 0) && (
        <>
          <p className="wg-spark mt-3 text-xs text-muted-foreground">Nuevos por mes</p>
          <Barras datos={historial} className="wg-spark mt-1" />
        </>
      )}
      {detalle && detalle.length > 0 && (
        <ul className="wg-mas mt-3 min-h-0 overflow-hidden divide-y divide-border border-t border-border">
          {detalle.map((d, i) => (
            <li key={i} className="flex justify-between gap-2 py-1.5 text-sm">
              <span className="truncate text-foreground">{d.etiqueta}</span>
              <span className="shrink-0 font-medium tabular-nums text-muted-foreground">{d.valor}</span>
            </li>
          ))}
        </ul>
      )}
    </Link>
  );
}
