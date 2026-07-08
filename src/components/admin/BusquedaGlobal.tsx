"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, FileText, User, Briefcase, Truck, MessageCircle, Package, Users2, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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

export default function BusquedaGlobal() {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [seleccionado, setSeleccionado] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Atajo de teclado Cmd+K / Ctrl+K
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAbierto((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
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
    }, 250);
  }, []);

  function abrir(resultado: Resultado) {
    setAbierto(false);
    setQuery("");
    setResultados([]);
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
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="flex items-center gap-2 rounded-lg border border-border bg-input/50 px-3 h-9 text-sm text-muted-foreground hover:bg-input/70 transition-colors"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Buscar...</span>
        <kbd className="hidden lg:inline text-[10px] font-mono border border-border rounded px-1 py-0.5 bg-muted">
          Ctrl K
        </kbd>
      </button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="p-0 gap-0 max-w-lg top-[20%] translate-y-0">
          <DialogTitle className="sr-only">Búsqueda global</DialogTitle>

          <div className="flex items-center gap-2 border-b border-border px-4">
            {buscando ? (
              <Loader2 className="h-4 w-4 text-muted-foreground animate-spin shrink-0" />
            ) : (
              <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            )}
            <input
              autoFocus
              placeholder="Buscar cotizaciones, clientes, proyectos, proveedores..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                buscar(e.target.value);
              }}
              onKeyDown={onInputKeyDown}
              className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {query.trim().length < 2 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Escribe al menos 2 letras para buscar en todo el CRM.
              </p>
            ) : resultados.length === 0 && !buscando ? (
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
                        <span className="block text-xs text-muted-foreground truncate">
                          {r.subtitulo}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
