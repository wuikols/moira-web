"use client";

import { motion, useReducedMotion } from "motion/react";
import AmbientGlow from "@/components/ui/ambient-glow";
import FloatingDecor from "@/components/ui/floating-decor";

const STEPS = [
  {
    titulo: "Cuéntanos tu visión",
    descripcion:
      "Completa nuestro cotizador en línea o escríbenos por WhatsApp. Cuéntanos tu fecha, tipo de evento y qué servicios necesitas.",
  },
  {
    titulo: "Recibe tu cotización",
    descripcion:
      "En 48 horas hábiles te enviamos una cotización personalizada con todos los detalles y precios adaptados a tu evento.",
  },
  {
    titulo: "Confirmamos los detalles",
    descripcion:
      "Coordinamos una reunión para afinar cada detalle, establecer el timeline del día y asegurarnos de que todo esté perfecto.",
  },
  {
    titulo: "Disfrutas tu evento",
    descripcion:
      "El día de tu evento, nuestro equipo se encarga de todo. Tú solo tienes que celebrar y crear recuerdos.",
  },
];

export default function HowWeWork() {
  const reduce = useReducedMotion();

  return (
    <section className="relative py-20 md:py-28 border-y border-border overflow-hidden">
      <AmbientGlow />
      <FloatingDecor />
      <div className="container-site relative z-10">
        <div className="max-w-xl mb-16">
          <p className="font-script text-3xl text-primary rotate-1 mb-1">
            simple y sin estrés
          </p>
          <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-4">
            ¿Cómo <span className="text-primary">trabajamos</span>?
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            Desde tu primera consulta hasta la entrega final, estamos contigo
            en cada paso.
          </p>
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-4 gap-10 lg:gap-8">
          <div
            aria-hidden
            className="hidden lg:block absolute top-[19px] left-[12.5%] right-[12.5%] h-px bg-border"
          />

          {STEPS.map((step, i) => (
            <motion.div
              key={step.titulo}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <span className="relative z-10 mb-5 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-4 ring-card">
                {i + 1}
              </span>
              <h3 className="font-heading text-lg text-foreground mb-2">
                {step.titulo}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {step.descripcion}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
