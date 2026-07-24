import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Allowlist de tipos de `actividades` que se muestran en la campanita de
 * notificaciones (Etapa D9, decisión #5) — no todo lo que ya registra
 * `actividades` es igual de relevante ahí. Quedan fuera a propósito:
 * mensaje_whatsapp (ya tiene su propio badge en el sidebar, sería ruido
 * duplicado y de alto volumen), propuesta_vista (informativo, no
 * accionable), y los tipos de auditoría (lead_editado, *_eliminado*,
 * contrato_eliminado, rol_*) — esos viven en la pestaña Actividad de cada
 * registro, no ameritan interrumpir con una notificación.
 */
export const TIPOS_NOTIFICABLES = [
  "lead_creado",
  "lead_creado_manual",
  "propuesta_enviada",
  "propuesta_aprobada",
  "propuesta_rechazada",
  "ficha_tecnica_creada",
  "contrato_generado",
  "contrato_firmado",
  "rfq_enviada",
  "orden_compra_enviada",
] as const;

export interface ActividadNotificable {
  id: string;
  tipo: string;
  entidad_tipo: string;
  entidad_id: string;
  datos: Record<string, unknown>;
  created_at: string;
}

export interface ActividadConHref extends ActividadNotificable {
  href: string;
}

/**
 * Traduce cada actividad a la URL real donde el usuario debe caer al hacer
 * clic. Verificado contra el código real de cada ruta que inserta en
 * `actividades` (no asumido): "propuesta"/"contrato"/"ficha_tecnica" ya
 * guardan `datos.cotizacion_id` en el mismo insert (no hace falta query
 * extra). "rfq" ya guarda `datos.proyecto_id`. "orden_compra" es el único
 * caso que necesita una consulta adicional — su `datos` solo trae
 * `proveedor_id`, el `proyecto_id` vive en la fila de `ordenes_compra`.
 */
export async function resolverHrefsActividades(
  actividades: ActividadNotificable[],
  supabase: SupabaseClient
): Promise<ActividadConHref[]> {
  const idsOrdenesCompra = actividades
    .filter((a) => a.entidad_tipo === "orden_compra")
    .map((a) => a.entidad_id);

  const proyectoPorOrdenCompra = new Map<string, string>();
  if (idsOrdenesCompra.length > 0) {
    const { data } = await supabase
      .from("ordenes_compra")
      .select("id, proyecto_id")
      .in("id", idsOrdenesCompra);
    for (const oc of data ?? []) {
      if (oc.proyecto_id) proyectoPorOrdenCompra.set(oc.id, oc.proyecto_id);
    }
  }

  return actividades.map((a) => ({ ...a, href: resolverHref(a, proyectoPorOrdenCompra) }));
}

function resolverHref(a: ActividadNotificable, proyectoPorOrdenCompra: Map<string, string>): string {
  switch (a.entidad_tipo) {
    case "lead":
      return `/admin/cotizaciones/${a.entidad_id}`;
    case "cliente":
      return "/admin/clientes";
    case "mensaje_contacto":
      return "/admin/mensajeria/mensajes-web";
    case "propuesta":
    case "contrato":
    case "ficha_tecnica": {
      const cotizacionId = a.datos.cotizacion_id;
      return typeof cotizacionId === "string" ? `/admin/cotizaciones/${cotizacionId}` : "/admin/cotizaciones";
    }
    case "rfq": {
      const proyectoId = a.datos.proyecto_id;
      return typeof proyectoId === "string" ? `/admin/proyectos/${proyectoId}` : "/admin/proyectos";
    }
    case "orden_compra": {
      const proyectoId = proyectoPorOrdenCompra.get(a.entidad_id);
      return proyectoId ? `/admin/proyectos/${proyectoId}` : "/admin/proyectos";
    }
    default:
      return "/admin";
  }
}
