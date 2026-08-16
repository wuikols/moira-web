import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Folio de una Solicitud, ej. 123 -> "SOL-000123" — mismo número que se le entrega al cliente. */
export function formatFolio(folio: number): string {
  return `SOL-${String(folio).padStart(6, "0")}`;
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

/** Hora de un mensaje de chat: solo HH:MM si es de hoy, fecha corta + hora si es de otro día. */
export function formatHoraMensaje(dateStr: string): string {
  const fecha = new Date(dateStr);
  const esHoy = fecha.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat("es-CL", {
    ...(esHoy ? {} : { day: "numeric", month: "short" }),
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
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

/**
 * Convierte un teléfono chileno en cualquier formato ("+56 9 6598 2816",
 * "56965982816", etc.) a solo dígitos con código de país, el formato que
 * requiere un link wa.me (ej. "56965982816"). Si `raw` viene vacío, usa
 * `fallback` (mismo criterio de respaldo en todo el sitio).
 */
export function telefonoWhatsappCL(raw: string | undefined | null, fallback = "56912345678"): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits || fallback;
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

/** Autoformatea un RUT chileno como 12.345.678-9 a medida que se escribe. */
export function formatRutMientrasEscribe(value: string): string {
  let raw = value.replace(/[^0-9Kk]/g, "");
  if (raw.length > 1) {
    const dv = raw.slice(-1);
    let num = raw.slice(0, -1);
    num = num.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    raw = `${num}-${dv}`.toUpperCase();
  }
  return raw;
}

/**
 * Autoformatea un número chileno mientras se escribe: móvil (empieza con 9)
 * como "+56 9 XXXX XXXX", fijo regional (código de área de 2 dígitos, ej.
 * 55 para Antofagasta) como "+56 XX XXXX XXXX".
 */
export function formatCelularCL(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("56")) digits = digits.slice(2);
  if (!digits) return "";

  const esMovil = digits[0] === "9";
  digits = digits.slice(0, esMovil ? 9 : 10);

  const codigoLen = esMovil ? 1 : 2;
  const codigo = digits.slice(0, codigoLen);
  const resto = digits.slice(codigoLen);
  const p1 = resto.slice(0, 4);
  const p2 = resto.slice(4, 8);

  let out = `+56 ${codigo}`;
  if (p1) out += ` ${p1}`;
  if (p2) out += ` ${p2}`;
  return out;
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
