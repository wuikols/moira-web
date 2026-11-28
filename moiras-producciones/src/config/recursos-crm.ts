import type { RecursoCrm, AccionCrm } from "@/types";

export interface RecursoCrmMeta {
  recurso: RecursoCrm;
  label: string;
  grupo: "Ventas" | "Operación" | "Bodega y proveedores" | "Personas" | "Sistema";
}

/**
 * Fuente única de verdad para la matriz de permisos (pantalla Roles y
 * Permisos). Los módulos los define el desarrollador acá — el admin solo
 * activa/desactiva combinaciones rol×recurso×acción ya existentes, nunca
 * crea un recurso nuevo desde la UI.
 */
export const RECURSOS_CRM: RecursoCrmMeta[] = [
  { recurso: "leads", label: "Solicitudes (leads)", grupo: "Ventas" },
  { recurso: "clientes", label: "Clientes", grupo: "Ventas" },
  { recurso: "propuestas", label: "Cotizaciones", grupo: "Ventas" },
  { recurso: "contratos", label: "Contratos", grupo: "Ventas" },
  { recurso: "proyectos", label: "Proyectos / Agenda", grupo: "Operación" },
  { recurso: "ficha_tecnica", label: "Ficha Técnica del Evento", grupo: "Operación" },
  { recurso: "proveedores", label: "Proveedores", grupo: "Bodega y proveedores" },
  { recurso: "proveedores_bancarios", label: "Datos bancarios de proveedores", grupo: "Bodega y proveedores" },
  { recurso: "pagos", label: "Pagos de clientes", grupo: "Ventas" },
  { recurso: "rfqs", label: "Cotizaciones a proveedores (RFQ)", grupo: "Bodega y proveedores" },
  { recurso: "ordenes_compra", label: "Órdenes de compra", grupo: "Bodega y proveedores" },
  { recurso: "bodega", label: "Bodega / Inventario", grupo: "Bodega y proveedores" },
  { recurso: "personal", label: "Personal freelance", grupo: "Personas" },
  { recurso: "facturacion", label: "Facturación", grupo: "Sistema" },
  { recurso: "usuarios", label: "Usuarios del CRM", grupo: "Sistema" },
  { recurso: "portafolio", label: "Portafolio (sitio público)", grupo: "Sistema" },
  { recurso: "configuracion", label: "Configuración del sitio", grupo: "Sistema" },
];

export const ACCIONES_CRM: { accion: AccionCrm; label: string }[] = [
  { accion: "read", label: "Ver" },
  { accion: "create", label: "Crear" },
  { accion: "edit", label: "Editar" },
  { accion: "delete", label: "Eliminar" },
];

// "whatsapp" ya no se muestra en la matriz, pero hay roles con ese permiso guardado:
// se acepta para que guardar un rol no falle ni borre filas existentes.
export const RECURSOS_CRM_VALORES = [...RECURSOS_CRM.map((r) => r.recurso), "whatsapp"] as unknown as [RecursoCrm, ...RecursoCrm[]];
export const ACCIONES_CRM_VALORES = ACCIONES_CRM.map((a) => a.accion) as [AccionCrm, ...AccionCrm[]];
