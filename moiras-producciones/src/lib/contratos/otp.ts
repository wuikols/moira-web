import { createHash } from "crypto";

export const OTP_EXPIRA_MINUTOS = 10;
export const OTP_MAX_INTENTOS = 5;

/** Código numérico de 6 dígitos, generado con un CSPRNG (no Math.random). */
export function generarCodigoOtp(): string {
  const numero = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(numero).padStart(6, "0");
}

/**
 * Nunca guardamos el código en texto plano — solo su hash. La defensa real
 * contra fuerza bruta es el límite de intentos y la ventana de expiración,
 * pero hashear evita que el código quede expuesto "a simple vista" en la
 * base de datos, logs de consultas, o un respaldo accidental.
 */
export function hashCodigoOtp(codigo: string): string {
  return createHash("sha256").update(codigo).digest("hex");
}
