import type { SupabaseClient } from "@supabase/supabase-js";
import { enviarPlantillaWhatsapp } from "@/lib/whatsapp/enviar";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import { TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";
import type { EventoTipo } from "@/types";
import { formatDate } from "@/lib/utils";

const NOMBRE_PLANTILLA = "notificacion_lead_nuevo";
const IDIOMA_PLANTILLA = "es_CL";

export interface DatosLeadNotificacion {
  nombre_cliente: string;
  tipo_evento: string;
  fecha_evento: string;
  telefono: string;
}

/**
 * Arma el array de variables en el orden exacto que espera la plantilla
 * `notificacion_lead_nuevo` aprobada en Meta: {{1}} nombre, {{2}} tipo de
 * evento, {{3}} fecha, {{4}} teléfono. Función pura — sin I/O.
 */
export function construirVariablesNotificacion(datos: DatosLeadNotificacion): string[] {
  const tipoEventoLabel = TIPO_EVENTO_LABEL[datos.tipo_evento as EventoTipo] ?? datos.tipo_evento;
  return [datos.nombre_cliente, tipoEventoLabel, formatDate(datos.fecha_evento), datos.telefono];
}

/**
 * Notifica por WhatsApp a los números del equipo configurados en
 * Ajustes → Empresa y sitio. Best-effort: nunca lanza, cualquier fallo
 * queda solo logueado — nunca debe hacer fallar la creación del lead.
 */
export async function notificarLeadNuevoPorWhatsapp(
  admin: SupabaseClient,
  datos: DatosLeadNotificacion
): Promise<void> {
  const config = await getConfiguracionSitio();
  const numeros = config?.whatsapp_numeros_notificacion ?? [];
  if (numeros.length === 0) return;

  const { data: plantilla, error } = await admin
    .from("whatsapp_plantillas")
    .select("idioma")
    .eq("nombre", NOMBRE_PLANTILLA)
    .maybeSingle();

  if (error) {
    console.error("Error buscando plantilla de notificación de lead:", error);
    return;
  }
  if (!plantilla) {
    console.warn(
      `Plantilla "${NOMBRE_PLANTILLA}" no encontrada — probablemente aún no aprobada en Meta. Se omite la notificación de WhatsApp.`
    );
    return;
  }

  const variables = construirVariablesNotificacion(datos);

  for (const numero of numeros) {
    const resultado = await enviarPlantillaWhatsapp(
      numero,
      NOMBRE_PLANTILLA,
      plantilla.idioma ?? IDIOMA_PLANTILLA,
      variables
    );
    if (!resultado.ok) {
      console.error(`WhatsApp: no se pudo notificar lead nuevo a ${numero}:`, resultado.error);
    }
  }
}
