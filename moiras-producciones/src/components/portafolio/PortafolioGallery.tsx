"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, PlayCircle } from "lucide-react";
import type { PortafolioItem, EventoTipo } from "@/types";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { parseVideoUrl } from "@/lib/video";

const FILTROS: { valor: EventoTipo | "todos"; label: string }[] = [
  { valor: "todos", label: "Todos" },
  { valor: "boda", label: "Bodas" },
  { valor: "graduacion", label: "Graduaciones" },
  { valor: "cumpleanos", label: "Cumpleaños" },
  { valor: "corporativo", label: "Corporativos" },
];

export default function PortafolioGallery({ items }: { items: PortafolioItem[] }) {
  const [filtro, setFiltro] = useState<EventoTipo | "todos">("todos");
  const [selected, setSelected] = useState<PortafolioItem | null>(null);

  const visibles =
    filtro === "todos" ? items : items.filter((i) => i.tipo_evento === filtro);

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <ImageOff className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
        <p className="text-muted-foreground">
          El portafolio se está preparando. Vuelve pronto.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-10 justify-center">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            onClick={() => setFiltro(f.valor)}
            className={cn(
              "px-4 py-1.5 rounded-full text-sm font-medium transition-all",
              filtro === f.valor
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {visibles.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          No hay elementos en esta categoría aún.
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
          {visibles.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="block w-full break-inside-avoid overflow-hidden rounded-xl border border-border group relative bg-card text-left"
            >
              <div className="relative overflow-hidden">
                <Image
                  src={item.imagen_url}
                  alt={item.titulo}
                  width={600}
                  height={400}
                  className="w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />
                {item.tipo_media === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <PlayCircle className="h-14 w-14 text-white drop-shadow-lg" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/85 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                  <div>
                    <p className="text-white font-semibold text-sm">{item.titulo}</p>
                    {item.descripcion && (
                      <p className="text-white/70 text-xs mt-0.5 line-clamp-2">
                        {item.descripcion}
                      </p>
                    )}
                  </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-x-100" />
              </div>
            </button>
          ))}
        </div>
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-3xl p-2 bg-card">
          {selected && (
            <>
              <DialogTitle className="sr-only">{selected.titulo}</DialogTitle>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-black">
                {selected.tipo_media === "video" && selected.video_url && parseVideoUrl(selected.video_url) ? (
                  <iframe
                    src={parseVideoUrl(selected.video_url)!.embedUrl}
                    title={selected.titulo}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full"
                  />
                ) : (
                  <Image
                    src={selected.imagen_url}
                    alt={selected.titulo}
                    fill
                    sizes="(min-width: 768px) 720px, 100vw"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="px-2 pb-1 pt-1">
                <p className="text-sm text-foreground">{selected.titulo}</p>
                {selected.descripcion && (
                  <p className="text-xs text-muted-foreground mt-0.5">{selected.descripcion}</p>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
