export type EventoTipo = "boda" | "graduacion" | "cumpleanos" | "corporativo" | "otro";

export type CotizacionEstado =
  | "nueva"
  | "en_revision"
  | "cotizacion_enviada"
  | "ganada"
  | "perdida";

export interface Cotizacion {
  id: string;
  created_at: string;
  updated_at: string;
  // Paso 1 – Tipo de evento
  tipo_evento: EventoTipo;
  // Paso 2 – Fecha y lugar
  fecha_evento: string;
  lugar_evento: string;
  region: string;
  // Paso 3 – Detalles de pareja / cliente
  nombre_cliente: string;
  nombre_pareja?: string;
  email: string;
  telefono: string;
  // Paso 4 – Número de invitados
  num_invitados: number;
  // Paso 5 – Servicios solicitados
  servicios: string[];
  // Paso 6 – Descripción libre
  descripcion?: string;
  // Paso 7 – Cómo nos conoció
  como_conocio?: string;
  // Paso 8 – Presupuesto estimado
  presupuesto_estimado?: string;
  // Admin
  estado: CotizacionEstado;
  notas_internas?: string;
  monto_cotizado?: number;
  archivo_pdf_url?: string;
  asignado_a?: string;
  cliente_id?: string;
  origen?: string;
}

export type PropuestaEstado = "enviada" | "vista" | "aprobada" | "rechazada";

export interface PropuestaItem {
  id: string;
  propuesta_id: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  orden: number;
}

export interface Propuesta {
  id: string;
  cotizacion_id: string;
  numero_version: number;
  token: string;
  estado: PropuestaEstado;
  monto_total: number;
  mensaje_cliente?: string;
  motivo_rechazo?: string;
  enviada_en?: string;
  vista_en?: string;
  decidida_en?: string;
  creada_por?: string;
  created_at: string;
  updated_at: string;
  propuesta_items?: PropuestaItem[];
}

export interface Rol {
  id: string;
  nombre: string;
  es_admin: boolean;
  descripcion?: string;
}

export type RecursoCrm =
  | "leads"
  | "clientes"
  | "propuestas"
  | "contratos"
  | "proyectos"
  | "proveedores"
  | "ordenes"
  | "facturacion"
  | "whatsapp"
  | "usuarios"
  | "portafolio";

export type AccionCrm = "read" | "create" | "edit" | "delete";

export interface RolPermiso {
  id: string;
  rol_id: string;
  recurso: RecursoCrm;
  accion: AccionCrm;
}

export interface UsuarioCrm {
  id: string;
  username: string;
  nombre_completo: string;
  email: string;
  telefono_whatsapp?: string;
  cargo?: string;
  area?: string;
  direccion?: string;
  celular?: string;
  rol_id: string;
  activo: boolean;
  debe_cambiar_password: boolean;
  created_at: string;
}

export interface UsuarioCrmConRol extends UsuarioCrm {
  rol: Rol;
}

export interface MensajeContacto {
  id: string;
  cliente_id?: string;
  nombre: string;
  email: string;
  telefono?: string;
  mensaje: string;
  estado: "nuevo" | "respondido";
  respondido_en?: string;
  asignado_a?: string;
  created_at: string;
}

export interface UsuarioCrmBasico {
  id: string;
  username: string;
  nombre_completo: string;
}

export interface PortafolioItem {
  id: string;
  created_at: string;
  titulo: string;
  descripcion?: string;
  tipo_evento: EventoTipo;
  imagen_url: string;
  destacado: boolean;
  orden: number;
}

export interface Servicio {
  slug: string;
  titulo: string;
  descripcion_corta: string;
  descripcion_larga: string;
  icono: string;
  features: string[];
  imagen_hero?: string;
  faq: { pregunta: string; respuesta: string }[];
}

export type CotizadorDraft = Partial<{
  tipo_evento: EventoTipo;
  fecha_evento: string;
  lugar_evento: string;
  region: string;
  // Selección auxiliar de la cascada región → provincia → comuna, solo para
  // restaurar el estado del formulario; el valor final se compone en `region`.
  provincia: string;
  comuna: string;
  nombre_cliente: string;
  nombre_pareja: string;
  email: string;
  telefono: string;
  num_invitados: number;
  servicios: string[];
  descripcion: string;
  como_conocio: string;
  presupuesto_estimado: string;
  consentimiento_aceptado: boolean;
}>;
