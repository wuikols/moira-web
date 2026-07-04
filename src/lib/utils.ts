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
