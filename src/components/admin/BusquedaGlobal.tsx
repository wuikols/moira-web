"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, FileText, User, Briefcase, Truck, MessageCircle, Package, Users2, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Resultado {
  tipo: "cotizacion" | "cliente" | "proyecto" | "proveedor" | "whatsapp" | "bodega" | "personal";
  id: string;
  titulo: string;
  subtitulo?: string;
  href: string;
}

const ICONOS = {
  cotizacion: FileText,
  cliente: User,
  proyecto: Briefcase,
  proveedor: Truck,
  whatsapp: MessageCircle,
  bodega: Package,
  personal: Users2,
} as const;

/**
 * Búsqueda global inline en el header (Etapa D9, feedback del cliente
 * 2026-07-12): antes era un modal disparado con Ctrl+K; ahora es un campo
 * siempre visible que filtra al instante en un desplegable debajo, sin
 * atajo de teclado — igual a como funciona el buscador de la referencia
 * que trajo el cliente.
 */
export default function BusquedaGlobal() {
  const router = useRouter();
  const contenedorRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [seleccionado, setSeleccionado] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onClickFuera(e: MouseEvent) {
      if (contenedorRef.current && !contenedorRef.current.contains(e.target as Node)) {
        setAbierto(false);
      }
    }
    document.addEventListener("mousedown", onClickFuera);
    return () => document.removeEventListener("mousedown", onClickFuera);
  }, []);

  const buscar = useCallback((texto: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (texto.trim().length < 2) {
      setResultados([]);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/buscar?q=${encodeURIComponent(texto)}`);
        const data = await res.json();
        setResultados(data.resultados ?? []);
        setSeleccionado(0);
      } catch {
        setResultados([]);
      } finally {
        setBuscando(false);
      }
    }, 200);
  }, []);

  function limpiar() {
    setQuery("");
    setResultados([]);
    setAbierto(false);
  }

  function abrir(resultado: Resultado) {
    limpiar();
    router.push(resultado.href);
  }

  function onInputKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSeleccionado((s) => Math.min(s + 1, resultados.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSeleccionado((s) => Math.max(s - 1, 0));
    } else if (e.key === "Enter" && resultados[seleccionado]) {
      e.preventDefault();
      abrir(resultados[seleccionado]);
    } else if (e.key === "Escape") {
      setAbierto(false);
    }
  }

  const mostrarPanel = abierto && query.trim().length >= 2;

  return (
    <div ref={contenedorRef} className="relative w-full max-w-sm">
      <div className="flex items-center gap-2 rounded-lg border border-border bg-input/50 px-3 h-9 focus-within:ring-2 focus-within:ring-ring transition-shadow">
        {buscando ? (
          <Loader2 className="h-3.5 w-3.5 text-muted-foreground animate-spin shrink-0" />
        ) : (
          <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        )}
        <input
          value={query}
          onFocus={() => setAbierto(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setAbierto(true);
            buscar(e.target.value);
          }}
          onKeyDown={onInputKeyDown}
          placeholder="Buscar cotizaciones, clientes, proyectos..."
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground min-w-0"
        />
        {query && (
          <button type="button" onClick={limpiar} className="shrink-0 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {mostrarPanel && (
        <div className="absolute left-0 right-0 top-full mt-1.5 max-h-80 overflow-y-auto rounded-lg border border-border bg-card shadow-lg p-2 z-50">
          {resultados.length === 0 && !buscando ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              Sin resultados para &ldquo;{query}&rdquo;.
            </p>
          ) : (
            resultados.map((r, i) => {
              const Icono = ICONOS[r.tipo];
              return (
                <button
                  key={`${r.tipo}-${r.id}`}
                  type="button"
                  onClick={() => abrir(r)}
                  onMouseEnter={() => setSeleccionado(i)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    i === seleccionado ? "bg-primary/10 text-primary" : "text-foreground"
                  )}
                >
                  <Icono className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">{r.titulo}</span>
                    {r.subtitulo && (
                      <span className="block text-xs text-muted-foreground truncate">{r.subtitulo}</span>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
