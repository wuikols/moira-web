import { z } from "zod";
import { HORA_REGEX, TELEFONO_CL_REGEX } from "@/lib/validaciones/cotizacion";

export const CAMPOS_EVENTO = [
  "tipo_evento",
  "fecha_evento",
  "hora_inicio",
  "hora_termino",
  "lugar_evento",
  "region",
  "nombre_cliente",
  "nombre_pareja",
  "email",
  "telefono",
  "num_invitados",
  "servicios",
  "descripcion",
  "como_conocio",
  "presupuesto_estimado",
] as const;

export type CampoEvento = (typeof CAMPOS_EVENTO)[number];

/** Mismos campos y mismas reglas que el cotizador web, sin consentimiento ni turnstile. */
export const camposEventoSchema = z.object({
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
  fecha_evento: z.string().min(1),
  hora_inicio: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  hora_termino: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  lugar_evento: z.string().min(1),
  region: z.string().min(1),
  nombre_cliente: z.string().min(1),
  nombre_pareja: z.string().optional(),
  email: z.string().email(),
  telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678"),
  num_invitados: z.number().int().positive(),
  servicios: z.array(z.string()).min(1),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
});

/**
 * El modelo siempre manda el valor de un campo como texto plano (así definimos
 * la herramienta `guardar_campo`). Esta función lo convierte al tipo real que
 * espera `camposEventoSchema` antes de validarlo campo por campo.
 */
export function coercionarCampo(nombre: CampoEvento, valorCrudo: string): unknown {
  if (nombre === "num_invitados") {
    const n = parseInt(valorCrudo.replace(/\D/g, ""), 10);
    return Number.isNaN(n) ? valorCrudo : n;
  }
  if (nombre === "servicios") {
    return valorCrudo
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return valorCrudo;
}
