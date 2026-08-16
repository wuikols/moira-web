/** Paleta de bloques de color sólido para tarjetas destacadas — naranja/blanco/negro */
export const TONE_CLASSES = {
  primary: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  ink: "bg-[#0B0B0D] text-white border border-white/15",
  white: "bg-card text-foreground border border-border",
  "primary-soft": "bg-primary/15 text-primary border border-primary/30",
} as const;

export type Tone = keyof typeof TONE_CLASSES;
