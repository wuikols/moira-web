import type { CotizacionEstado, EventoTipo } from "@/types";

/**
 * Fuente única de verdad para labels de campos de una Solicitud —
 * usado tanto por el selector de Estado (CotizacionActions) como por el
 * historial de Actividad (antes → después), para no duplicar el mapeo.
 */
export const ESTADOS: { valor: CotizacionEstado; label: string }[] = [
  { valor: "nueva", label: "Nueva" },
  { valor: "en_revision", label: "En revisión" },
  { valor: "cotizacion_enviada", label: "Cotización enviada" },
  { valor: "ganada", label: "Ganada" },
  { valor: "perdida", label: "Perdida" },
];

export const ESTADO_LABEL: Record<CotizacionEstado, string> = Object.fromEntries(
  ESTADOS.map((e) => [e.valor, e.label])
) as Record<CotizacionEstado, string>;

export const TIPO_EVENTO_LABEL: Record<EventoTipo, string> = {
  boda: "Boda",
  graduacion: "Graduación",
  cumpleanos: "Cumpleaños",
  corporativo: "Corporativo",
  otro: "Otro",
};

/** Labels legibles de los campos editables de una Solicitud, para el historial de Gestión. */
export const CAMPO_SOLICITUD_LABEL: Record<string, string> = {
  tipo_evento: "Tipo de evento",
  fecha_evento: "Fecha del evento",
  hora_inicio: "Hora de inicio",
  hora_termino: "Hora de término",
  lugar_evento: "Lugar del evento",
  region: "Región",
  nombre_cliente: "Nombre del cliente",
  nombre_pareja: "Nombre de la pareja",
  email: "Email",
  telefono: "Teléfono",
  num_invitados: "N.º de invitados",
  servicios: "Servicios solicitados",
  descripcion: "Descripción",
  como_conocio: "Cómo nos conoció",
  presupuesto_estimado: "Presupuesto estimado",
  estado: "Estado",
  notas_internas: "Notas internas",
  asignado_a: "Asignado a",
};

export function labelCampoSolicitud(campo: string): string {
  return CAMPO_SOLICITUD_LABEL[campo] ?? campo.replaceAll("_", " ");
}
