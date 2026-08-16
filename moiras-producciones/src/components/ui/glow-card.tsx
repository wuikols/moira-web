"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GlowCardProps {
  children: ReactNode;
  className?: string;
  /** Variantes ligadas a la paleta de Moiras Producciones */
  glowColor?: "primary" | "secondary" | "accent";
  size?: "sm" | "md" | "lg";
  width?: string | number;
  height?: string | number;
  /** Si es true, ignora `size` y usa width/height o className para el tamaño */
  customSize?: boolean;
  /** Color de fondo base de la tarjeta; usar "transparent" cuando el color sólido lo aporta un contenedor padre */
  backdrop?: string;
}

// Matices HSL de los tokens de marca: naranja fuego, amarillo dorado, cian eléctrico
const GLOW_COLOR_MAP: Record<NonNullable<GlowCardProps["glowColor"]>, { base: number; spread: number }> = {
  primary: { base: 25, spread: 0 },
  secondary: { base: 41, spread: 0 },
  accent: { base: 186, spread: 0 },
};

const SIZE_MAP: Record<NonNullable<GlowCardProps["size"]>, string> = {
  sm: "w-48 h-64",
  md: "w-64 h-80",
  lg: "w-80 h-96",
};

export function GlowCard({
  children,
  className = "",
  glowColor = "primary",
  size = "md",
  width,
  height,
  customSize = false,
  backdrop = "hsl(0 0% 60% / 0.06)",
}: GlowCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncPointer = (e: PointerEvent) => {
      const { clientX: x, clientY: y } = e;
      const el = cardRef.current;
      if (!el) return;
      el.style.setProperty("--x", x.toFixed(2));
      el.style.setProperty("--xp", (x / window.innerWidth).toFixed(2));
      el.style.setProperty("--y", y.toFixed(2));
      el.style.setProperty("--yp", (y / window.innerHeight).toFixed(2));
    };

    document.addEventListener("pointermove", syncPointer, { passive: true });
    return () => document.removeEventListener("pointermove", syncPointer);
  }, []);

  const { base, spread } = GLOW_COLOR_MAP[glowColor];

  const style: CSSProperties & Record<string, string | number> = {
    "--base": base,
    "--spread": spread,
    "--radius": "14",
    "--border": "2",
    "--backdrop": backdrop,
    "--backup-border": "var(--backdrop)",
    "--size": "220",
    "--outer": "1",
    "--border-size": "calc(var(--border, 2) * 1px)",
    "--spotlight-size": "calc(var(--size, 150) * 1px)",
    "--hue": "calc(var(--base) + (var(--xp, 0) * var(--spread, 0)))",
    backgroundImage: `radial-gradient(
      var(--spotlight-size) var(--spotlight-size) at
      calc(var(--x, 0) * 1px)
      calc(var(--y, 0) * 1px),
      hsl(var(--hue, 25) calc(var(--saturation, 100) * 1%) calc(var(--lightness, 60) * 1%) / var(--bg-spot-opacity, 0.08)), transparent
    )`,
    backgroundColor: "var(--backdrop, transparent)",
    backgroundSize: "calc(100% + (2 * var(--border-size))) calc(100% + (2 * var(--border-size)))",
    backgroundPosition: "50% 50%",
    backgroundAttachment: "fixed",
    border: "var(--border-size) solid var(--backup-border)",
    position: "relative",
    touchAction: "none",
    ...(width !== undefined && { width: typeof width === "number" ? `${width}px` : width }),
    ...(height !== undefined && { height: typeof height === "number" ? `${height}px` : height }),
  };

  return (
    <div
      ref={cardRef}
      data-glow
      style={style}
      className={cn(
        !customSize && SIZE_MAP[size],
        !customSize && "aspect-3/4",
        "rounded-xl relative shadow-[0_1rem_2rem_-1rem_black] backdrop-blur-[5px]",
        className
      )}
    >
      <div data-glow className="pointer-events-none absolute inset-0" />
      {children}
    </div>
  );
}
