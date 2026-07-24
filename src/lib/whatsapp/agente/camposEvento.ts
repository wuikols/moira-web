import { z } from "zod";
import { HORA_REGEX, TELEFONO_CL_REGEX } from "@/lib/validaciones/cotizacion";
import { PROVINCIAS_RM } from "@/config/ubicaciones";
import { SERVICIOS } from "@/config/servicios";
import { formatTelefonoCL, formatRutCL } from "@/lib/utils";

const REGION_METROPOLITANA = "Región Metropolitana";

function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(new RegExp("[\\u0300-\\u036f]", "g"), "")
    .toLowerCase()
    .trim();
}

/**
 * Recibe la comuna que dio el cliente y arma el mismo formato de "region"
 * que usa el cotizador web ("Comuna, Región Metropolitana") — solo si la
 * comuna coincide con una de la Región Metropolitana (única zona operativa
 * hoy en el wizard web). Si no coincide (fuera de RM, o texto libre tipo
 * "a coordinar"), se guarda el texto tal cual, sin bloquear la conversación.
 */
function componerRegion(valorCrudo: string): string {
  const comunas = PROVINCIAS_RM.flatMap((p) => p.comunas);
  const match = comunas.find((c) => normalizar(c) === normalizar(valorCrudo));
  return match ? `${match}, ${REGION_METROPOLITANA}` : valorCrudo;
}

/**
 * El modelo guarda "servicios" usando el título exacto de una de las 10
 * categorías de src/config/servicios.ts (así se lo pide el prompt), pero el
 * resto del CRM — cotizador web, PDF de cotización, filtros — trabaja con el
 * slug de esa misma categoría (ver Step5Servicios.tsx / CotizacionCamposForm.tsx).
 * Si un ítem no calza con ninguna categoría (el cliente pidió algo fuera del
 * catálogo), se guarda tal cual en vez de perderlo.
 */
function mapearServiciosASlugs(valorCrudo: string): string {
  // Un título del catálogo ("Espectáculo, Animación y Talento") puede traer
  // una coma adentro — probar el string completo ANTES de partirlo evita que
  // ese caso se corte en dos pedazos que ya no calzan con ninguna categoría.
  const matchCompleto = SERVICIOS.find((s) => normalizar(s.titulo) === normalizar(valorCrudo));
  if (matchCompleto) return matchCompleto.slug;

  return valorCrudo
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((item) => {
      const match = SERVICIOS.find((s) => normalizar(s.titulo) === normalizar(item));
      return match ? match.slug : item;
    })
    .join(",");
}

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
  "rut",
  "razon_social",
  "giro",
  "direccion_cliente",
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
  // Mínimo nombre + un apellido — el bot tiene instrucción de pedir el
  // nombre completo (ver promptSistema.ts), esto solo evita que quede
  // guardado con un único nombre de pila si el cliente no lo completó.
  nombre_cliente: z.string().min(1).refine(
    (v) => v.trim().split(/\s+/).length >= 2,
    "Necesito nombre y al menos un apellido"
  ),
  nombre_pareja: z.string().optional(),
  email: z.string().email(),
  telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678"),
  num_invitados: z.number().int().positive(),
  servicios: z.array(z.string()).min(1),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
  // Datos del cliente cotizante para boleta/factura — opcionales, no
  // bloquean crear_solicitud si el cliente no los tiene o no los da.
  rut: z.string().optional(),
  razon_social: z.string().optional(),
  giro: z.string().optional(),
  direccion_cliente: z.string().optional(),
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
  if (nombre === "region") {
    return componerRegion(valorCrudo);
  }
  if (nombre === "telefono") {
    // El cliente suele dar el número corto ("989008619") o pedirle al bot
    // que use "el mismo número" (el modelo ya lo recibe resuelto desde
    // promptSistema.ts en ese caso) — formatTelefonoCL normaliza cualquiera
    // de esas formas al +56 9 XXXX XXXX que exige TELEFONO_CL_REGEX.
    return formatTelefonoCL(valorCrudo);
  }
  if (nombre === "servicios") {
    return mapearServiciosASlugs(valorCrudo)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (nombre === "rut") {
    // Best-effort: se formatea igual que en el panel admin, pero no se
    // rechaza si el dígito verificador no calza — es opcional y el admin
    // lo puede corregir después en la ficha del cliente.
    return formatRutCL(valorCrudo);
  }
  return valorCrudo;
}
