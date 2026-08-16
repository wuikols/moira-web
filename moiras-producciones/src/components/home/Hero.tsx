"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Phone, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn, telefonoWhatsappCL } from "@/lib/utils";
import BackgroundParticles3D from "./BackgroundParticles3D";

const SLIDE_DURATION = 6000;

export interface HeroSlideData {
  imagen: string;
  alt: string;
  titulo: string;
  script?: string;
  descripcion: string;
  flip: boolean;
}

/** Slides de respaldo — se usan si no hay ninguna diapositiva activa configurada en Ajustes → Slider de inicio. */
const DEFAULT_SLIDES: HeroSlideData[] = [
  {
    imagen: "/images/hero-matrimonio-v2.png",
    alt: "Pareja de novios celebrando su matrimonio al aire libre",
    titulo: "El evento que estaba escrito para ti",
    script: "para tu momento especial",
    descripcion:
      "Cubrimos tu matrimonio completo, desde que te preparas hasta el último brindis de la noche.",
    flip: false,
  },
  {
    imagen: "/images/servicio-fotografia-graduacion-v2.png",
    alt: "Graduados celebrando lanzando sus birretes al aire",
    titulo: "Celebra tu logro como se merece",
    script: "un capítulo que cierra en grande",
    descripcion:
      "Vamos a tu ceremonia de graduación a registrar todo, incluido el momento en que los birretes vuelan por el aire.",
    flip: true,
  },
  {
    imagen: "/images/gallery-corporativo-v2.png",
    alt: "Evento corporativo elegante con invitados brindando",
    titulo: "Eventos que elevan tu marca",
    script: "profesionalismo en cada detalle",
    descripcion:
      "Diseñamos y montamos tu evento corporativo -escenario, sonido, ambientación- y coordinamos el día completo para que tú solo recibas a tus invitados.",
    flip: false,
  },
  {
    imagen: "/images/cta-banner-v2.png",
    alt: "Invitados bailando y celebrando en una fiesta",
    titulo: "Cada cumpleaños es una fiesta única",
    script: "para celebrar sin límites",
    descripcion:
      "Nos encargamos de los detalles de tu cumpleaños para que tú estés en la pista bailando, no resolviendo problemas.",
    flip: true,
  },
  {
    imagen: "/images/servicio-espectaculo-talento-v2.png",
    alt: "Artista en vivo animando un espectáculo nocturno",
    titulo: "Espectáculos que no se olvidan",
    script: "energía que contagia",
    descripcion:
      "Ponemos el artista en vivo, el sonido y las luces que hacen que un show se sienta grande.",
    flip: false,
  },
];

export default function Hero({ slides, telefono }: { slides?: HeroSlideData[]; telefono?: string }) {
  const WA = telefonoWhatsappCL(telefono);
  const SLIDES = slides && slides.length > 0 ? slides : DEFAULT_SLIDES;
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => {
      setActive((i) => (i + 1) % SLIDES.length);
    }, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [reduceMotion, SLIDES.length]);

  const slide = SLIDES[Math.min(active, SLIDES.length - 1)];

  return (
    <section className="relative -mt-16 md:-mt-[72px] min-h-[100dvh] overflow-hidden bg-[#0B0B0D] lg:bg-background">
      {/* Imagen — sección con foto, siempre en tratamiento oscuro sin importar el tema del sitio */}
      <div
        className={cn(
          "absolute inset-0",
          slide.flip ? "lg:right-[44%] lg:left-0" : "lg:left-[44%] lg:right-0"
        )}
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={slide.imagen}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <Image
              src={slide.imagen}
              alt={slide.alt}
              fill
              priority
              sizes="(min-width: 1024px) 56vw, 100vw"
              className="object-cover"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-[#0B0B0D]/55 lg:hidden" />
        <div
          className={cn(
            "absolute inset-0 hidden lg:block",
            slide.flip
              ? "bg-gradient-to-l from-background via-background/25 to-transparent"
              : "bg-gradient-to-r from-background via-background/25 to-transparent"
          )}
        />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0B0B0D]/70 to-transparent lg:hidden" />
        
        {/* Efecto 3D de partículas flotantes */}
        <BackgroundParticles3D />
      </div>

      <div className="relative z-10 container-site">
        <div
          className={cn(
            "max-w-xl py-28 md:py-32 lg:min-h-[100dvh] lg:flex lg:flex-col lg:justify-center lg:py-0 transition-[margin] duration-700",
            slide.flip ? "lg:ml-auto" : "lg:mr-auto"
          )}
        >
          <motion.span
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground mb-6"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Productora de eventos en Chile
          </motion.span>

          <div className="grid">
            <AnimatePresence mode="sync">
              <motion.div
                key={slide.titulo}
                initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 300, damping: 28, mass: 0.9 },
                }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: -18,
                        transition: { duration: 0.25, ease: [0.4, 0, 1, 1] },
                      }
                }
                className="[grid-area:1/1] self-start"
              >
                <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl leading-[1.08] text-white lg:text-foreground text-balance mb-2">
                  {slide.titulo}
                </h1>
                <div className="overflow-hidden py-1 -my-1">
                  <motion.p
                    initial={reduceMotion ? false : { opacity: 0, y: 26 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: reduceMotion
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 280,
                            damping: 24,
                            mass: 0.9,
                            delay: 0.06,
                          },
                    }}
                    className="font-script text-4xl md:text-5xl text-primary mb-6 -rotate-1"
                  >
                    {slide.script}
                  </motion.p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="grid mb-10">
            <AnimatePresence mode="sync">
              <motion.p
                key={slide.descripcion}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.1 } }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transition: { duration: 0.2 } }}
                className="[grid-area:1/1] text-base md:text-lg text-white/70 lg:text-muted-foreground max-w-md leading-relaxed"
              >
                {slide.descripcion}
              </motion.p>
            </AnimatePresence>
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, type: "spring", stiffness: 200 }}
            className="flex flex-col sm:flex-row gap-4 mb-10"
          >
            <Link href="/cotizar" className={cn(buttonVariants({ size: "lg" }))}>
              Cotizar mi evento
            </Link>

            <a
              href={`https://wa.me/${WA}?text=${encodeURIComponent("Hola! Me interesa saber más sobre sus servicios")}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "border-white/25 text-white lg:border-border lg:text-foreground"
              )}
            >
              <Phone className="h-4 w-4" />
              Hablar por WhatsApp
            </a>
          </motion.div>

          <div className={cn("flex items-center gap-2", slide.flip && "lg:justify-end")}>
            {SLIDES.map((s, i) => (
              <button
                key={s.imagen}
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ir al slide ${i + 1}`}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === active ? "w-6 bg-primary" : "w-1.5 bg-white/30 lg:bg-foreground/20"
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
