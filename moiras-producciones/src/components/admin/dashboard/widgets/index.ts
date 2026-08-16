import type { ComponentType } from "react";
import type { DashboardWidgetId } from "@/config/dashboard-widgets";
import WidgetClientesRegistrados from "./WidgetClientesRegistrados";
import WidgetSolicitudesTotales from "./WidgetSolicitudesTotales";
import WidgetProyectosEnProduccion from "./WidgetProyectosEnProduccion";
import WidgetEventosProximos7Dias from "./WidgetEventosProximos7Dias";
import WidgetIngresosPorMes from "./WidgetIngresosPorMes";
import WidgetSolicitudesPorTipo from "./WidgetSolicitudesPorTipo";
import WidgetProximosEventos from "./WidgetProximosEventos";
import WidgetUltimasSolicitudes from "./WidgetUltimasSolicitudes";
import WidgetPagos from "./WidgetPagos";
import WidgetPropuestasPendientes from "./WidgetPropuestasPendientes";
import WidgetContratosPorFirmar from "./WidgetContratosPorFirmar";
import WidgetFichasTecnicasIncompletas from "./WidgetFichasTecnicasIncompletas";
import WidgetProveedoresActivos from "./WidgetProveedoresActivos";
import WidgetCotizacionesProveedoresPendientes from "./WidgetCotizacionesProveedoresPendientes";
import WidgetOrdenesCompraPendientes from "./WidgetOrdenesCompraPendientes";
import WidgetBodegaResumen from "./WidgetBodegaResumen";
import WidgetPersonalDisponible from "./WidgetPersonalDisponible";
import WidgetWhatsappSinLeer from "./WidgetWhatsappSinLeer";
import WidgetUsuariosActivos from "./WidgetUsuariosActivos";
import WidgetPortafolioPublicado from "./WidgetPortafolioPublicado";

/** Mapa id -> componente. Cada widget es un Server Component que hace su
 *  propia consulta — agregar uno nuevo es escribir el componente, sumarlo
 *  acá y a DASHBOARD_WIDGETS (src/config/dashboard-widgets.ts). */
export const COMPONENTES_WIDGETS: Record<DashboardWidgetId, ComponentType> = {
  clientes_registrados: WidgetClientesRegistrados,
  solicitudes_totales: WidgetSolicitudesTotales,
  proyectos_en_produccion: WidgetProyectosEnProduccion,
  eventos_proximos_7_dias: WidgetEventosProximos7Dias,
  ingresos_por_mes: WidgetIngresosPorMes,
  solicitudes_por_tipo: WidgetSolicitudesPorTipo,
  proximos_eventos: WidgetProximosEventos,
  ultimas_solicitudes: WidgetUltimasSolicitudes,
  pagos: WidgetPagos,
  propuestas_pendientes: WidgetPropuestasPendientes,
  contratos_por_firmar: WidgetContratosPorFirmar,
  fichas_tecnicas_incompletas: WidgetFichasTecnicasIncompletas,
  proveedores_activos: WidgetProveedoresActivos,
  cotizaciones_proveedores_pendientes: WidgetCotizacionesProveedoresPendientes,
  ordenes_compra_pendientes: WidgetOrdenesCompraPendientes,
  bodega_resumen: WidgetBodegaResumen,
  personal_disponible: WidgetPersonalDisponible,
  whatsapp_sin_leer: WidgetWhatsappSinLeer,
  usuarios_activos: WidgetUsuariosActivos,
  portafolio_publicado: WidgetPortafolioPublicado,
};
