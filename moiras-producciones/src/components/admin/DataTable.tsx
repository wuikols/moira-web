"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface ColumnaDef<T> {
  clave: string;
  titulo: string;
  /** Valor usado para ordenar y para la búsqueda de texto. */
  valor: (fila: T) => string | number;
  /** Render custom de la celda; si falta, se muestra `valor`. */
  render?: (fila: T) => React.ReactNode;
  ordenable?: boolean;
  /** Ocultar la columna en pantallas angostas. */
  ocultarEnMovil?: boolean;
}

export interface FiltroDef<T> {
  titulo: string;
  opciones: { valor: string; label: string }[];
  aplicar: (fila: T, valor: string) => boolean;
  /** "pills" (default): fila de botones — cómodo con pocas opciones. "select": dropdown — mejor con muchas. */
  variante?: "pills" | "select";
}

const POR_PAGINA = 15;

/**
 * Tabla estándar del panel: búsqueda de texto, filtro por estado, orden por
 * columna y paginación — todo client-side (los volúmenes del negocio son de
 * cientos de filas, no miles; si algún día crece, se pagina en el servidor).
 */
export default function DataTable<T>({
  filas,
  columnas,
  filtro,
  filtros,
  onFilaClick,
  vacio,
}: {
  filas: T[];
  columnas: ColumnaDef<T>[];
  /** Un solo filtro. Para más de uno, usar `filtros` en su lugar. */
  filtro?: FiltroDef<T>;
  /** Varios filtros combinables (AND) — cada uno con su propia fila de botones. */
  filtros?: FiltroDef<T>[];
  onFilaClick?: (fila: T) => void;
  vacio?: React.ReactNode;
}) {
  const todosLosFiltros = useMemo(() => filtros ?? (filtro ? [filtro] : []), [filtros, filtro]);

  const [busqueda, setBusqueda] = useState("");
  const [filtrosActivos, setFiltrosActivos] = useState<string[]>(() => todosLosFiltros.map(() => "todos"));
  const [ordenPor, setOrdenPor] = useState<string | null>(null);
  const [ordenAsc, setOrdenAsc] = useState(true);
  const [pagina, setPagina] = useState(0);

  const filasProcesadas = useMemo(() => {
    let resultado = filas;

    todosLosFiltros.forEach((f, i) => {
      const valor = filtrosActivos[i];
      if (valor && valor !== "todos") {
        resultado = resultado.filter((fila) => f.aplicar(fila, valor));
      }
    });

    const texto = busqueda.trim().toLowerCase();
    if (texto) {
      resultado = resultado.filter((f) =>
        columnas.some((c) => String(c.valor(f)).toLowerCase().includes(texto))
      );
    }

    if (ordenPor) {
      const col = columnas.find((c) => c.clave === ordenPor);
      if (col) {
        resultado = [...resultado].sort((a, b) => {
          const va = col.valor(a);
          const vb = col.valor(b);
          const cmp =
            typeof va === "number" && typeof vb === "number"
              ? va - vb
              : String(va).localeCompare(String(vb), "es");
          return ordenAsc ? cmp : -cmp;
        });
      }
    }

    return resultado;
  }, [filas, columnas, todosLosFiltros, filtrosActivos, busqueda, ordenPor, ordenAsc]);

  const totalPaginas = Math.max(1, Math.ceil(filasProcesadas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas - 1);
  const filasVisibles = filasProcesadas.slice(
    paginaActual * POR_PAGINA,
    (paginaActual + 1) * POR_PAGINA
  );

  function toggleOrden(clave: string) {
    if (ordenPor === clave) {
      setOrdenAsc((v) => !v);
    } else {
      setOrdenPor(clave);
      setOrdenAsc(true);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Barra de herramientas */}
      <div className="flex flex-col sm:flex-row gap-2 p-3 border-b border-border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder="Buscar..."
            value={busqueda}
            onChange={(e) => {
              setBusqueda(e.target.value);
              setPagina(0);
            }}
            className="pl-9 h-9"
          />
        </div>

        {todosLosFiltros.map((f, i) =>
          f.variante === "select" ? (
            <div key={f.titulo} className="flex items-center gap-1.5">
              {todosLosFiltros.length > 1 && (
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  {f.titulo}:
                </span>
              )}
              <Select
                value={filtrosActivos[i]}
                onValueChange={(v) => {
                  setFiltrosActivos((prev) => prev.map((val, idx) => (idx === i ? v ?? "todos" : val)));
                  setPagina(0);
                }}
              >
                <SelectTrigger size="sm" className="w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {f.opciones.map((op) => (
                    <SelectItem key={op.valor} value={op.valor}>
                      {op.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div key={f.titulo} className="flex items-center gap-1.5 overflow-x-auto">
              {todosLosFiltros.length > 1 && (
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap pr-0.5">
                  {f.titulo}:
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setFiltrosActivos((prev) => prev.map((v, idx) => (idx === i ? "todos" : v)));
                  setPagina(0);
                }}
                className={cn(
                  "px-3 h-9 rounded-lg text-xs font-medium whitespace-nowrap transition-colors",
                  filtrosActivos[i] === "todos"
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                Todos
              </button>
              {f.opciones.map((op) => (
                <button
                  key={op.valor}
                  type="button"
                  onClick={() => {
                    setFiltrosActivos((prev) => prev.map((v, idx) => (idx === i ? op.valor : v)));
                    setPagina(0);
                  }}
                  className={cn(
                    "px-3 h-9 rounded-lg text-xs font-medium whitespace-nowrap transition-colors",
                    filtrosActivos[i] === op.valor
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {op.label}
                </button>
              ))}
            </div>
          )
        )}
      </div>

      {filasProcesadas.length === 0 ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          {vacio ?? "Sin resultados."}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted border-b border-border">
                <tr>
                  {columnas.map((col) => (
                    <th
                      key={col.clave}
                      className={cn(
                        "text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider",
                        col.ocultarEnMovil && "hidden md:table-cell"
                      )}
                    >
                      {col.ordenable ? (
                        <button
                          type="button"
                          onClick={() => toggleOrden(col.clave)}
                          className="inline-flex items-center gap-1 hover:text-foreground transition-colors"
                        >
                          {col.titulo}
                          {ordenPor === col.clave ? (
                            ordenAsc ? (
                              <ArrowUp className="h-3 w-3" />
                            ) : (
                              <ArrowDown className="h-3 w-3" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        col.titulo
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filasVisibles.map((fila, i) => (
                  <tr
                    key={i}
                    onClick={onFilaClick ? () => onFilaClick(fila) : undefined}
                    className={cn(
                      "transition-colors",
                      onFilaClick && "cursor-pointer hover:bg-muted/50"
                    )}
                  >
                    {columnas.map((col) => (
                      <td
                        key={col.clave}
                        className={cn("px-4 py-3.5", col.ocultarEnMovil && "hidden md:table-cell")}
                      >
                        {col.render ? col.render(fila) : String(col.valor(fila))}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPaginas > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-border">
              <span className="text-xs text-muted-foreground">
                {filasProcesadas.length} resultado{filasProcesadas.length !== 1 && "s"} · página{" "}
                {paginaActual + 1} de {totalPaginas}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={paginaActual === 0}
                  onClick={() => setPagina(paginaActual - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={paginaActual >= totalPaginas - 1}
                  onClick={() => setPagina(paginaActual + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
