/**
 * Presets de paleta del sitio público, editables desde el panel
 * (Ajustes → Empresa y sitio). Cada preset define los 3 acentos de marca
 * para modo claro y oscuro; los colores de fondo/texto neutros NO cambian —
 * así ningún preset puede dejar el sitio ilegible.
 *
 * El color de texto sobre cada acento se calcula por luminancia
 * (foregroundPara), nunca se guarda a mano.
 */

export interface PaletaColores {
  primary: string;
  secondary: string;
  accent: string;
}

export interface PaletaPreset {
  slug: string;
  nombre: string;
  descripcion: string;
  claro: PaletaColores;
  oscuro: PaletaColores;
}

export const PALETA_DEFAULT_SLUG = "fuego";

export const PALETAS: PaletaPreset[] = [
  {
    slug: "fuego",
    nombre: "Fuego (original)",
    descripcion: "Naranja fuego, dorado y cian eléctrico — la identidad actual.",
    claro: { primary: "#FF6A00", secondary: "#FFB000", accent: "#00A8BF" },
    oscuro: { primary: "#FF6A00", secondary: "#FFB000", accent: "#00E5FF" },
  },
  {
    slug: "dorado",
    nombre: "Dorado elegante",
    descripcion: "Dorado champán con detalles cálidos — bodas de alta gama.",
    claro: { primary: "#B8860B", secondary: "#D4A843", accent: "#8B6F47" },
    oscuro: { primary: "#D4A843", secondary: "#E8C97A", accent: "#B8977E" },
  },
  {
    slug: "rosa",
    nombre: "Rosa romántico",
    descripcion: "Rosa intenso con dorado suave — celebraciones románticas.",
    claro: { primary: "#DB2777", secondary: "#E8A33D", accent: "#9D4EDD" },
    oscuro: { primary: "#F472B6", secondary: "#FFC96B", accent: "#C77DFF" },
  },
  {
    slug: "burdeo",
    nombre: "Vino burdeo",
    descripcion: "Burdeo profundo con cobre — elegancia clásica.",
    claro: { primary: "#8C1D2F", secondary: "#B8703E", accent: "#5B7065" },
    oscuro: { primary: "#C24D5E", secondary: "#D99A6C", accent: "#8FA898" },
  },
  {
    slug: "corporativo",
    nombre: "Azul corporativo",
    descripcion: "Azul profesional con gris acero — eventos de empresa.",
    claro: { primary: "#1D4ED8", secondary: "#0891B2", accent: "#64748B" },
    oscuro: { primary: "#3B82F6", secondary: "#22D3EE", accent: "#94A3B8" },
  },
  {
    slug: "esmeralda",
    nombre: "Esmeralda",
    descripcion: "Verde esmeralda con dorado — frescura natural.",
    claro: { primary: "#047857", secondary: "#CA8A04", accent: "#0E7490" },
    oscuro: { primary: "#10B981", secondary: "#EAB308", accent: "#22D3EE" },
  },
  {
    slug: "violeta",
    nombre: "Violeta",
    descripcion: "Violeta vibrante con rosa — fiestas y graduaciones.",
    claro: { primary: "#7C3AED", secondary: "#DB2777", accent: "#2563EB" },
    oscuro: { primary: "#A78BFA", secondary: "#F472B6", accent: "#60A5FA" },
  },
  {
    slug: "turquesa",
    nombre: "Turquesa",
    descripcion: "Turquesa tropical con coral — eventos de verano.",
    claro: { primary: "#0D9488", secondary: "#F97316", accent: "#0284C7" },
    oscuro: { primary: "#2DD4BF", secondary: "#FB923C", accent: "#38BDF8" },
  },
  {
    slug: "navidad",
    nombre: "Navidad",
    descripcion: "Rojo navideño con verde pino y dorado — diciembre.",
    claro: { primary: "#B91C1C", secondary: "#B8860B", accent: "#15803D" },
    oscuro: { primary: "#EF4444", secondary: "#D4A843", accent: "#4ADE80" },
  },
  {
    slug: "fiestas-patrias",
    nombre: "Fiestas Patrias",
    descripcion: "Rojo y azul con blanco — septiembre chileno.",
    claro: { primary: "#DC2626", secondary: "#1D4ED8", accent: "#B45309" },
    oscuro: { primary: "#F87171", secondary: "#60A5FA", accent: "#FBBF24" },
  },
  {
    slug: "halloween",
    nombre: "Halloween",
    descripcion: "Naranja calabaza con morado — octubre.",
    claro: { primary: "#EA580C", secondary: "#7C3AED", accent: "#65A30D" },
    oscuro: { primary: "#FB923C", secondary: "#A78BFA", accent: "#A3E635" },
  },
  {
    slug: "verano",
    nombre: "Verano",
    descripcion: "Amarillo sol con coral y celeste — enero y febrero.",
    claro: { primary: "#D97706", secondary: "#E11D48", accent: "#0284C7" },
    oscuro: { primary: "#FBBF24", secondary: "#FB7185", accent: "#38BDF8" },
  },
  {
    slug: "invierno",
    nombre: "Invierno",
    descripcion: "Azul hielo con plata — eventos de temporada fría.",
    claro: { primary: "#0369A1", secondary: "#64748B", accent: "#7C3AED" },
    oscuro: { primary: "#38BDF8", secondary: "#CBD5E1", accent: "#A78BFA" },
  },
  {
    slug: "monocromo",
    nombre: "Monocromo",
    descripcion: "Negro y grises con un solo acento sutil — minimalista.",
    claro: { primary: "#18181B", secondary: "#52525B", accent: "#71717A" },
    oscuro: { primary: "#E4E4E7", secondary: "#A1A1AA", accent: "#D4D4D8" },
  },
  {
    slug: "amanecer",
    nombre: "Amanecer",
    descripcion: "Degradé cálido: coral, ámbar y lavanda.",
    claro: { primary: "#E11D48", secondary: "#D97706", accent: "#8B5CF6" },
    oscuro: { primary: "#FB7185", secondary: "#FBBF24", accent: "#C4B5FD" },
  },
  {
    slug: "bosque",
    nombre: "Bosque",
    descripcion: "Verde bosque con terracota — rústico y natural.",
    claro: { primary: "#166534", secondary: "#C2410C", accent: "#854D0E" },
    oscuro: { primary: "#4ADE80", secondary: "#FB923C", accent: "#FACC15" },
  },
];

export function getPaleta(slug: string): PaletaPreset | undefined {
  return PALETAS.find((p) => p.slug === slug);
}

/**
 * Color de texto legible sobre un color dado, por luminancia relativa (WCAG).
 * Devuelve el negro o el off-white del design system.
 */
export function foregroundPara(hex: string): string {
  const limpio = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(limpio)) return "#F8F9FA";

  const canal = (i: number) => {
    const c = parseInt(limpio.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const luminancia = 0.2126 * canal(0) + 0.7152 * canal(2) + 0.0722 * canal(4);

  return luminancia > 0.35 ? "#0B0B0D" : "#F8F9FA";
}

export function esHexValido(valor: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(valor);
}

/** Construye el bloque CSS de overrides para una paleta (claro + oscuro). */
export function cssParaPaleta(claro: PaletaColores, oscuro: PaletaColores): string {
  const vars = (c: PaletaColores) =>
    `--primary:${c.primary};--primary-foreground:${foregroundPara(c.primary)};` +
    `--secondary:${c.secondary};--secondary-foreground:${foregroundPara(c.secondary)};` +
    `--accent:${c.accent};--accent-foreground:${foregroundPara(c.accent)};` +
    `--ring:${c.primary};`;
  return `:root{${vars(claro)}}.dark{${vars(oscuro)}}`;
}
