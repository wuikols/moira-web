"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface AnimatedStatProps {
  label: string;
  /** Para estadísticas numéricas: cuenta desde 0 hasta target */
  target?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  /** Para estadísticas no numéricas (ej. "Chile"): se muestra tal cual, solo con fade */
  text?: string;
  delay?: number;
  className?: string;
  valueClassName?: string;
}

export function AnimatedStat({
  label,
  target,
  decimals = 0,
  prefix = "",
  suffix = "",
  text,
  delay = 0,
  className,
  valueClassName,
}: AnimatedStatProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, amount: 0.5 });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? (target ?? 0) : 0);

  useEffect(() => {
    if (target === undefined) return;
    if (reduceMotion) {
      setDisplay(target);
      return;
    }
    if (!inView) {
      setDisplay(0);
      return;
    }
    let raf: number;
    const duration = 1400;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, reduceMotion]);

  return (
    <motion.div
      ref={ref}
      animate={reduceMotion ? undefined : { opacity: inView ? 1 : 0, y: inView ? 0 : 16 }}
      initial={false}
      transition={{ duration: 0.5, delay: inView ? delay : 0, ease: [0.16, 1, 0.3, 1] }}
      className={cn("group flex flex-col items-center text-center", className)}
    >
      <motion.span
        whileHover={reduceMotion ? undefined : { scale: 1.08 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "font-heading font-extrabold text-foreground leading-none tabular-nums transition-colors duration-300 group-hover:text-primary",
          valueClassName
        )}
      >
        {target !== undefined ? (
          <>
            {prefix}
            {display.toFixed(decimals)}
            {suffix}
          </>
        ) : (
          text
        )}
      </motion.span>
      <span className="text-sm text-muted-foreground mt-2">{label}</span>
    </motion.div>
  );
}
