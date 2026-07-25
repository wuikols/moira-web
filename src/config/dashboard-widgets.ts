import type { RecursoCrm } from "@/types";

export type DashboardWidgetId =
  | "clientes_registrados"
  | "solicitudes_totales"
  | "proyectos_en_produccion"
  | "eventos_proximos_7_dias"
  | "ingresos_por_mes"
  | "solicitudes_por_tipo"
  | "proximos_eventos"
  | "ultimas_solicitudes"
  | "pagos"
  | "propuestas_pendientes"
  | "contratos_por_firmar"
  | "fichas_tecnicas_incompletas"
  | "proveedores_activos"
  | "cotizaciones_proveedores_pendientes"
  | "ordenes_compra_pendientes"
  | "bodega_resumen"
  | "personal_disponible"
  | "whatsapp_sin_leer"
  | "usuarios_activos"
  | "portafolio_publicado";

export interface DashboardWidgetMeta {
  id: DashboardWidgetId;
  titulo: string;
  recurso: RecursoCrm;
  grupo: "Ventas" | "Operación" | "Bodega y proveedores" | "Personas" | "Sistema";
  /** Geometría por defecto en la grilla libre de 12 columnas (ver DashboardWidgetsGrid). */
  w: number;
  h: number;
  minW: number;
  minH: number;
}

/** Geometría base por tipo de widget — KPI chico, gráfico, lista o tarjeta de pagos.
 *  minH refleja lo que el contenido necesita para no desbordar la tarjeta (ver
 *  DashboardWidgetsGrid, que además clipea con overflow-hidden como resguardo). */
const KPI = { w: 3, h: 1, minW: 2, minH: 1 } as const;
const GRAFICO = { w: 6, h: 3, minW: 4, minH: 3 } as const;
const LISTA = { w: 4, h: 3, minW: 3, minH: 2 } as const;
const PAGOS = { w: 3, h: 3, minW: 3, minH: 3 } as const;

/**
 * Fuente única de verdad de los widgets del Dashboard — mismo patrón que
 * RECURSOS_CRM: el desarrollador define acá qué widgets existen y a qué
 * recurso están atados; el admin solo cura cuáles vienen por rol (pantalla
 * Widgets por Rol) y cada usuario ajusta los suyos encima de eso.
 *
 * Visibilidad final de un widget para un usuario (ver
 * src/lib/dashboard/resolverWidgets.ts): sin permiso sobre `recurso` nunca se
 * muestra, pase lo que pase en las otras dos capas (rol_dashboard_widgets,
 * usuario_dashboard_widgets).
 */
export const DASHBOARD_WIDGETS: DashboardWidgetMeta[] = [
  { id: "clientes_registrados", titulo: "Clientes registrados", recurso: "clientes", grupo: "Ventas", ...KPI },
  { id: "solicitudes_totales", titulo: "Solicitudes totales", recurso: "leads", grupo: "Ventas", ...KPI },
  { id: "proyectos_en_produccion", titulo: "Proyectos en producción", recurso: "proyectos", grupo: "Operación", ...KPI },
  { id: "eventos_proximos_7_dias", titulo: "Eventos próximos 7 días", recurso: "proyectos", grupo: "Operación", ...KPI },
  { id: "ingresos_por_mes", titulo: "Ingresos por mes", recurso: "contratos", grupo: "Ventas", ...GRAFICO },
  { id: "solicitudes_por_tipo", titulo: "Solicitudes por tipo de evento", recurso: "leads", grupo: "Ventas", ...GRAFICO },
  { id: "proximos_eventos", titulo: "Próximos eventos", recurso: "proyectos", grupo: "Operación", ...LISTA },
  { id: "ultimas_solicitudes", titulo: "Últimas solicitudes", recurso: "leads", grupo: "Ventas", ...LISTA },
  { id: "pagos", titulo: "Pagos", recurso: "pagos", grupo: "Ventas", ...PAGOS },
  { id: "propuestas_pendientes", titulo: "Propuestas esperando respuesta", recurso: "propuestas", grupo: "Ventas", ...KPI },
  { id: "contratos_por_firmar", titulo: "Contratos por firmar", recurso: "contratos", grupo: "Ventas", ...KPI },
  { id: "fichas_tecnicas_incompletas", titulo: "Fichas técnicas sin ítems cargados", recurso: "ficha_tecnica", grupo: "Operación", ...KPI },
  { id: "proveedores_activos", titulo: "Proveedores activos", recurso: "proveedores", grupo: "Bodega y proveedores", ...KPI },
  { id: "cotizaciones_proveedores_pendientes", titulo: "Cotizaciones a proveedores esperando respuesta", recurso: "rfqs", grupo: "Bodega y proveedores", ...KPI },
  { id: "ordenes_compra_pendientes", titulo: "Órdenes de compra pendientes", recurso: "ordenes_compra", grupo: "Bodega y proveedores", ...KPI },
  { id: "bodega_resumen", titulo: "Bodega / activos por devolver", recurso: "bodega", grupo: "Bodega y proveedores", ...KPI },
  { id: "personal_disponible", titulo: "Personal freelance disponible", recurso: "personal", grupo: "Personas", ...KPI },
  { id: "whatsapp_sin_leer", titulo: "Conversaciones de WhatsApp sin leer", recurso: "whatsapp", grupo: "Operación", ...KPI },
  { id: "usuarios_activos", titulo: "Usuarios activos", recurso: "usuarios", grupo: "Sistema", ...KPI },
  { id: "portafolio_publicado", titulo: "Proyectos publicados en el sitio", recurso: "portafolio", grupo: "Sistema", ...KPI },
];

export function metaWidget(id: string): DashboardWidgetMeta | undefined {
  return DASHBOARD_WIDGETS.find((w) => w.id === id);
}
