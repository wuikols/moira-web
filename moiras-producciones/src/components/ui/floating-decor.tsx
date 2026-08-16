"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

interface Shape {
  emoji: string;
  className: string;
  delay: number;
  duration: number;
}

const SHAPES: Shape[] = [
  { emoji: "✨", className: "top-[12%] left-[6%] text-3xl", delay: 0, duration: 7 },
  { emoji: "🎉", className: "top-[68%] left-[4%] text-2xl", delay: 0.6, duration: 8 },
  { emoji: "●", className: "top-[22%] left-[92%] text-lg text-primary", delay: 0.3, duration: 6 },
  { emoji: "🎊", className: "top-[78%] left-[90%] text-3xl", delay: 0.9, duration: 9 },
  { emoji: "○", className: "top-[45%] left-[3%] text-2xl text-secondary", delay: 1.2, duration: 7.5 },
  { emoji: "♪", className: "top-[10%] left-[80%] text-2xl text-primary/80", delay: 0.4, duration: 6.5 },
];

/**
 * Elementos decorativos flotantes (emojis + formas) para darle vida a
 * secciones de texto plano, inspirado en el uso de íconos ambientales de
 * sitios de productoras de eventos modernas. Composición propia con la
 * paleta de marca, no un calco de ninguna referencia puntual.
 */
export default function FloatingDecor({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div
      aria-hidden
      className={cn("absolute inset-0 pointer-events-none overflow-hidden", className)}
    >
      {SHAPES.map((s, i) => (
        <motion.span
          key={i}
          className={cn("absolute select-none opacity-40", s.className)}
          animate={
            reduce
              ? undefined
              : { y: [0, -14, 0], rotate: [0, 8, 0], opacity: [0.25, 0.5, 0.25] }
          }
          transition={{
            duration: s.duration,
            delay: s.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {s.emoji}
        </motion.span>
      ))}
    </div>
  );
}
