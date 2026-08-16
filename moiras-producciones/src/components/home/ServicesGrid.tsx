"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { SERVICIOS } from "@/config/servicios";
import { cn } from "@/lib/utils";

const FEATURED_SLUGS = [
  "fotografia-cobertura",
  "video-edicion",
  "montaje-escenarios",
  "iluminacion-efectos",
  "decoracion-ambientacion",
  "espectaculo-talento",
];

const FEATURED = FEATURED_SLUGS
  .map((slug) => SERVICIOS.find((s) => s.slug === slug))
  .filter((s): s is NonNullable<typeof s> => Boolean(s));

const SPANS = [
  "sm:col-span-2 lg:col-span-2 lg:row-span-2", // destacado
  "sm:col-span-2 lg:col-span-2 lg:row-span-1",
  "lg:col-span-1 lg:row-span-1",
  "lg:col-span-1 lg:row-span-1",
  "sm:col-span-2 lg:col-span-2 lg:row-span-1",
  "sm:col-span-2 lg:col-span-2 lg:row-span-1",
];

export default function ServicesGrid() {
  const reduce = useReducedMotion();

  return (
    <section className="py-20 md:py-28">
      <div className="container-site">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <p className="font-script text-3xl text-primary -rotate-1 mb-1">
              todo en un mismo lugar
            </p>
            <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-4">
              Nuestros <span className="text-primary">servicios</span>
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Cubrimos cada aspecto de tu evento para que solo tengas que
              disfrutar.
            </p>
          </div>
          <Link
            href="/servicios"
            className={cn(buttonVariants({ variant: "outline" }), "self-start md:self-auto")}
          >
            Ver todos los servicios
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-3 gap-4">
          {FEATURED.map((s, i) => (
            <motion.div
              key={s.slug}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              className={SPANS[i]}
            >
              <Link
                href={`/servicios/${s.slug}`}
                className="group relative flex h-full min-h-[220px] flex-col justify-end overflow-hidden rounded-xl ring-1 ring-border"
              >
                {s.imagen_hero && (
                  <Image
                    src={s.imagen_hero}
                    alt={s.titulo}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/30 to-transparent" />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-xl" />
                <span className="absolute bottom-0 left-0 right-0 h-[3px] origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />

                <div className="relative z-10 p-6 pt-10 bg-gradient-to-t from-[#0B0B0D]/90 via-[#0B0B0D]/70 to-transparent backdrop-blur-[2px]">
                  <h3 className="font-heading text-xl text-white mb-1.5 [text-shadow:0_1px_8px_rgb(0_0_0_/_0.5)]">
                    {s.titulo}
                  </h3>
                  <p className="text-sm text-white/80 leading-relaxed max-w-sm">
                    {s.descripcion_corta}
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-primary opacity-70 transition-all duration-300 group-hover:opacity-100 group-hover:gap-2.5">
                    <span>Ver detalles</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
