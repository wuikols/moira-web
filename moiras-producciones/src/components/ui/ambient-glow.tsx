"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Fondo decorativo con manchas de color suaves y movimiento sutil,
 * para darle vida a secciones de texto plano. Usar como capa absoluta
 * dentro de un contenedor con `position: relative` y `overflow: hidden`.
 */
export default function AmbientGlow({ className }: { className?: string }) {
  const reduce = useReducedMotion();

  return (
    <div aria-hidden className={className ?? "absolute inset-0 pointer-events-none overflow-hidden"}>
      <motion.div
        className="absolute -top-1/2 -left-1/4 w-[80%] h-[140%] rounded-full bg-primary/[0.06] blur-[100px]"
        animate={reduce ? undefined : { x: [0, 30, 0], y: [0, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-1/2 -right-1/4 w-[70%] h-[130%] rounded-full bg-accent/[0.06] blur-[100px]"
        animate={reduce ? undefined : { x: [0, -25, 0], y: [0, -15, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}
