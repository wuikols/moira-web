"use client";

import { Heart, GraduationCap, Wine, PartyPopper, Mic2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { GlowCard } from "@/components/ui/glow-card";
import { cn } from "@/lib/utils";
import { TONE_CLASSES } from "@/lib/tone-classes";

const EVENT_TYPES = [
  { icon: Heart, label: "Matrimonios", tone: "primary" as const },
  { icon: PartyPopper, label: "Cumpleaños", tone: "white" as const },
  { icon: GraduationCap, label: "Graduaciones", tone: "ink" as const },
  { icon: Mic2, label: "Shows y espectáculos", tone: "primary-soft" as const },
  { icon: Wine, label: "Corporativos", tone: "secondary" as const },
];

export default function EventTypes() {
  const reduce = useReducedMotion();

  return (
    <section className="py-14 md:py-20 border-b border-border">
      <div className="container-site">
        <h2 className="font-heading text-2xl md:text-3xl text-foreground mb-8 text-center md:text-left">
          Producimos toda clase de <span className="text-primary">celebraciones</span>
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {EVENT_TYPES.map((event, i) => (
            <motion.div
              key={event.label}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.4 }}
              whileHover={reduce ? undefined : { y: -6 }}
              transition={{ duration: 0.4, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className={cn("relative rounded-2xl shadow-sm overflow-hidden", TONE_CLASSES[event.tone])}
            >
              <GlowCard
                glowColor="primary"
                customSize
                backdrop="transparent"
                className="!rounded-2xl !border-0 !shadow-none flex flex-col items-center gap-3 px-4 py-7 text-center"
              >
                <event.icon
                  className="h-9 w-9 text-neutral-500 dark:text-white"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span className="text-sm font-bold">{event.label}</span>
              </GlowCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
