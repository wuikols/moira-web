"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PortafolioItem } from "@/types";

const TIPO_LABEL: Record<string, string> = {
  boda: "Matrimonio",
  graduacion: "Graduación",
  cumpleanos: "Cumpleaños",
  corporativo: "Corporativo",
  otro: "Evento",
};

const SPANS = [
  "col-span-2 row-span-2",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
  "col-span-1 row-span-1",
];

// Respaldo: se usa solo mientras el portafolio real no tenga suficientes items cargados.
const FALLBACK_ITEMS = [
  {
    src: "/images/servicio-fotografia-matrimonio-v2.png",
    titulo: "Ceremonia íntima al atardecer",
    categoria: "Matrimonio",
  },
  {
    src: "/images/gallery-corporativo-v2.png",
    titulo: "Cena de gala corporativa",
    categoria: "Corporativo",
  },
  {
    src: "/images/servicio-fotografia-graduacion-v2.png",
    titulo: "Ceremonia de titulación",
    categoria: "Graduación",
  },
  {
    src: "/images/servicio-decoracion-eventos-v2.png",
    titulo: "Ambientación de recepción",
    categoria: "Decoración",
  },
  {
    src: "/images/servicio-video-cinematografico-v2.png",
    titulo: "Producción audiovisual en vivo",
    categoria: "Audiovisual",
  },
];

export default function GalleryPreview({ items = [] }: { items?: PortafolioItem[] }) {
  const reduce = useReducedMotion();
  const [selected, setSelected] = useState<number | null>(null);

  const source =
    items.length >= 5
      ? items.slice(0, 5).map((item) => ({
          src: item.imagen_url,
          titulo: item.titulo,
          categoria: TIPO_LABEL[item.tipo_evento] ?? "Evento",
        }))
      : FALLBACK_ITEMS;

  const GALLERY_ITEMS = source.map((item, i) => ({ ...item, span: SPANS[i] }));
  const active = selected !== null ? GALLERY_ITEMS[selected] : null;

  return (
    <section className="py-20 md:py-28">
      <div className="container-site">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <p className="font-script text-3xl text-primary -rotate-1 mb-1">
              momentos que hablan solos
            </p>
            <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-4">
              Nuestro <span className="text-primary">portafolio</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Una muestra de los momentos que hemos producido para nuestros
              clientes en Chile.
            </p>
          </div>
          <Link
            href="/portafolio"
            className={cn(buttonVariants({ variant: "outline" }), "self-start md:self-auto")}
          >
            Ver galería completa
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 md:grid-rows-2 gap-3 md:h-[520px]">
          {GALLERY_ITEMS.map((item, i) => (
            <motion.button
              key={item.src}
              type="button"
              onClick={() => setSelected(i)}
              initial={reduce ? false : { opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className={cn(
                "group relative overflow-hidden rounded-xl ring-1 ring-border text-left aspect-square md:aspect-auto",
                item.span
              )}
            >
              <Image
                src={item.src}
                alt={item.titulo}
                fill
                sizes="(min-width: 768px) 30vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/85 via-[#0B0B0D]/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              <span className="absolute bottom-3 left-3 text-sm font-medium text-white opacity-0 translate-y-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0">
                {item.titulo}
              </span>
              <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-primary transition-transform duration-500 ease-out group-hover:scale-x-100" />
            </motion.button>
          ))}
        </div>
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-3xl p-2 bg-card">
          {active && (
            <>
              <DialogTitle className="sr-only">{active.titulo}</DialogTitle>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg">
                <Image
                  src={active.src}
                  alt={active.titulo}
                  fill
                  sizes="(min-width: 768px) 720px, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between px-2 pb-1 pt-1">
                <p className="text-sm text-foreground">{active.titulo}</p>
                <span className="text-xs text-muted-foreground">{active.categoria}</span>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
