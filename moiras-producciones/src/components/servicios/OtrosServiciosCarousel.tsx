"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SERVICIO_ICON_MAP } from "@/config/servicio-icons";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Servicio } from "@/types";

export default function OtrosServiciosCarousel({ items }: { items: Servicio[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: false,
    align: "start",
    dragFree: true,
  });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi]);

  return (
    <div className="relative">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-5">
          {items.map((s) => {
            const OtroIcon = SERVICIO_ICON_MAP[s.icono] ?? Camera;
            return (
              <Link
                key={s.slug}
                href={`/servicios/${s.slug}`}
                className="group relative flex flex-col min-w-[280px] shrink-0 overflow-hidden rounded-xl ring-1 ring-border"
              >
                <div className="relative h-36 w-full overflow-hidden">
                  {s.imagen_hero && (
                    <Image
                      src={s.imagen_hero}
                      alt={s.titulo}
                      fill
                      sizes="280px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/30 to-transparent" />
                  <div className="absolute bottom-3 left-3 flex items-center justify-center w-9 h-9 rounded-lg bg-primary/15 backdrop-blur-sm">
                    <OtroIcon className="h-4 w-4 text-primary" />
                  </div>
                </div>
                <div className="bg-card p-4">
                  <h3 className="font-heading text-foreground group-hover:text-primary transition-colors mb-1">
                    {s.titulo}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {s.descripcion_corta}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={scrollPrev}
        disabled={!canPrev}
        aria-label="Servicio anterior"
        className={cn(
          "absolute top-1/3 -left-4 hidden md:flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground/70 shadow-lg transition-all hover:text-foreground hover:border-primary/40",
          !canPrev && "opacity-0 pointer-events-none"
        )}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={scrollNext}
        disabled={!canNext}
        aria-label="Siguiente servicio"
        className={cn(
          "absolute top-1/3 -right-4 hidden md:flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground/70 shadow-lg transition-all hover:text-foreground hover:border-primary/40",
          !canNext && "opacity-0 pointer-events-none"
        )}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
