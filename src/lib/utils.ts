import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCLP(amount: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("es-CL", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(dateStr));
}

/**
 * Autoformatea un teléfono chileno mientras se escribe, sin importar el
 * formato de entrada: +56 9 XXXX XXXX (móvil) o +56 X XXXX XXXX / +56 XX XXXX XXXX
 * (fijo, según si la región tiene código de área de 1 o 2 dígitos).
 */
export function formatTelefonoCL(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("56")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = digits.slice(1);

  if (digits.length === 0) return "";

  const isMobile = digits[0] === "9";
  const areaLen = isMobile ? 1 : digits.length > 9 ? 2 : 1;
  digits = digits.slice(0, areaLen + 8);

  const area = digits.slice(0, areaLen);
  const rest = digits.slice(areaLen);
  const g1 = rest.slice(0, 4);
  const g2 = rest.slice(4, 8);

  return ["+56", area, g1, g2].filter(Boolean).join(" ");
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/**
 * Valida que un teléfono chileno ya formateado (ver formatTelefonoCL) esté
 * completo: +56 9 XXXX XXXX (móvil) o +56 X(X) XXXX XXXX (fijo).
 */
export function isValidTelefonoCL(value: string): boolean {
  return /^\+56 \d{1,2} \d{4} \d{4}$/.test(value.trim());
}

/**
 * Valida un RUT chileno (persona o empresa) verificando su dígito
 * verificador con el algoritmo módulo 11. Acepta puntos y guion opcionales.
 */
export function isValidRutCL(value: string): boolean {
  const limpio = value.trim().toUpperCase().replace(/[.\s]/g, "");
  const match = /^(\d{7,8})-?([0-9K])$/.exec(limpio);
  if (!match) return false;

  const [, cuerpo, dv] = match;
  let suma = 0;
  let multiplicador = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resto = 11 - (suma % 11);
  const dvEsperado = resto === 11 ? "0" : resto === 10 ? "K" : String(resto);

  return dv === dvEsperado;
}

/** Formatea un RUT chileno como 12.345.678-9. */
export function formatRutCL(value: string): string {
  const limpio = value.trim().toUpperCase().replace(/[.\s-]/g, "");
  if (limpio.length < 2) return limpio;
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  const cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${cuerpoFormateado}-${dv}`;
}

export type EstadoVencimiento = "sin_fecha" | "vigente" | "por_vencer" | "vencido";

/** Estado de vencimiento de un documento, para mostrar como badge. "Por vencer" = vence en 30 días o menos. */
export function estadoVencimiento(fechaVencimiento?: string | null): EstadoVencimiento {
  if (!fechaVencimiento) return "sin_fecha";
  const dias = (new Date(fechaVencimiento).getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  if (dias < 0) return "vencido";
  if (dias <= 30) return "por_vencer";
  return "vigente";
}
