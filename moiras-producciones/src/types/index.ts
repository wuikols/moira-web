export type EventoTipo = "boda" | "graduacion" | "cumpleanos" | "corporativo" | "otro";

export interface ProvinciaChile {
  nombre: string;
  comunas: string[];
}

export interface RegionChile {
  region: string;
  numero: string;
  provincias: ProvinciaChile[];
}

export type CotizacionEstado =
  | "nueva"
  | "en_revision"
  | "cotizacion_enviada"
  | "ganada"
  | "perdida";

export interface Cotizacion {
  id: string;
  folio: number;
  created_at: string;
  updated_at: string;
  // Paso 1 – Tipo de evento
  tipo_evento: EventoTipo;
  // Paso 2 – Fecha y lugar
  fecha_evento: string;
  hora_inicio?: string;
  hora_termino?: string;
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
  archivo_pdf_url?: string;
  asignado_a?: string;
  cliente_id?: string;
  origen?: string;
}

export interface Cliente {
  id: string;
  tipo?: string;
  nombre?: string;
  nombre_pareja?: string;
  email?: string;
  telefono?: string;
  rut?: string;
  razon_social?: string;
  giro?: string;
  direccion?: string;
  comuna?: string;
  created_at: string;
  updated_at: string;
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

export type ContratoEstado = "generado" | "firmado";

export interface ContratoHito {
  id: string;
  contrato_id: string;
  descripcion: string;
  monto: number;
  fecha_vencimiento?: string;
  orden: number;
}

export interface Contrato {
  id: string;
  propuesta_id: string;
  cotizacion_id: string;
  numero_version: number;
  token: string;
  estado: ContratoEstado;
  contenido_html?: string;
  hash_documento?: string;
  monto_total: number;
  mensaje_cliente?: string;
  politica_cancelacion_cliente?: string;
  generado_por?: string;
  enviado_en?: string;
  firmado_en?: string;
  ficha_tecnica_id?: string;
  created_at: string;
  updated_at: string;
  contrato_hitos?: ContratoHito[];
}

export const MEDIOS_PAGO = [
  "transferencia",
  "tarjeta_debito",
  "tarjeta_credito",
  "pos",
  "link_pago",
  "otro",
] as const;

export type MedioPago = (typeof MEDIOS_PAGO)[number];

export const MEDIO_PAGO_LABEL: Record<MedioPago, string> = {
  transferencia: "Transferencia",
  tarjeta_debito: "Tarjeta de débito",
  tarjeta_credito: "Tarjeta de crédito",
  pos: "POS",
  link_pago: "Link de pago",
  otro: "Otro",
};

export interface Pago {
  id: string;
  contrato_id: string;
  monto: number;
  fecha_pago: string;
  medio_pago: MedioPago;
  referencia?: string;
  comprobante_path?: string;
  registrado_por?: string;
  created_at: string;
  updated_at: string;
}

/** Estado calculado de un hito tras aplicarle la cascada de pagos — nunca se guarda, se deriva. */
export type EstadoHitoPago = "pendiente" | "parcial" | "pagado";

export interface HitoConEstadoPago extends ContratoHito {
  estado: EstadoHitoPago;
  montoPagado: number;
  saldo: number;
}

export interface FichaTecnicaEventoItem {
  id: string;
  ficha_tecnica_id: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  orden: number;
}

export type PlanoElementoTipo =
  | "mesa_redonda"
  | "mesa_rectangular"
  | "escenario"
  | "pista_baile"
  | "barra"
  | "dj"
  | "entrada"
  | "muro_led"
  | "otro";

export interface PlanoElementoMuroLed {
  moduloAnchoMm: number;
  moduloAltoMm: number;
  columnas: number;
  filas: number;
}

export interface PlanoElemento {
  id: string;
  tipo: PlanoElementoTipo;
  x: number;
  y: number;
  ancho: number;
  alto: number;
  rotacion: number;
  etiqueta?: string;
  propiedades?: PlanoElementoMuroLed;
}

export interface FichaTecnicaFoto {
  id: string;
  ficha_tecnica_id: string;
  archivo_path: string;
  descripcion?: string;
  orden: number;
  created_at: string;
}

/**
 * Anexo A del Contrato — ítems + notas técnicas del evento, congelados al
 * generar el contrato. No confundir con la OCI (oci/oci_items), la ficha
 * técnica operativa post-firma de bodega/proveedores.
 */
export interface FichaTecnicaEvento {
  id: string;
  cotizacion_id: string;
  // Opcional: la Ficha Técnica ahora puede crearse antes de que exista una
  // Propuesta (para cotizar con proveedores primero) — se completa recién
  // cuando el cliente aprueba una Propuesta, momento en que sus ítems
  // reemplazan a los cargados a mano.
  propuesta_id?: string;
  contrato_id?: string;
  items_congelados_en?: string;
  notas_tecnicas?: string;
  ancho_salon_m?: number;
  largo_salon_m?: number;
  plano_elementos: PlanoElemento[];
  plano_exportado_path?: string;
  plano_actualizado_en?: string;
  creado_por?: string;
  created_at: string;
  updated_at: string;
  ficha_tecnica_items?: FichaTecnicaEventoItem[];
  ficha_tecnica_fotos?: FichaTecnicaFoto[];
}

export interface Firma {
  id: string;
  contrato_id: string;
  nombre_firmante: string;
  email_firmante: string;
  rut_firmante?: string;
  metodo_verificacion: string;
  ip?: string;
  user_agent?: string;
  hash_documento: string;
  firmado_en: string;
}

export type ProyectoEstado = "planificacion" | "en_curso" | "finalizado" | "cancelado";

export interface Proyecto {
  id: string;
  contrato_id: string;
  cotizacion_id: string;
  cliente_id?: string;
  nombre: string;
  tipo_evento: string;
  fecha_evento: string;
  lugar_evento: string;
  estado: ProyectoEstado;
  productor_id?: string;
  coordinador_id?: string;
  created_at: string;
  updated_at: string;
}

export type PersonalDocumentoTipo =
  | "contrato_prestacion_servicios"
  | "certificado_antecedentes"
  | "otro";

export interface PersonalFreelanceDocumento {
  id: string;
  freelancer_id: string;
  tipo: PersonalDocumentoTipo;
  archivo_path: string;
  fecha_emision?: string;
  fecha_vencimiento?: string;
  created_at: string;
}

export interface PersonalFreelance {
  id: string;
  nombre: string;
  rut?: string;
  especialidad: string;
  email?: string;
  telefono?: string;
  direccion?: string;
  comuna?: string;
  tarifa_referencia?: number;
  portfolio_url?: string;
  banco?: string;
  tipo_cuenta?: string;
  numero_cuenta?: string;
  notas?: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
  personal_freelance_documentos?: PersonalFreelanceDocumento[];
}

export type EstadoPagoPersonal = "pendiente" | "pagado";

export interface ProyectoPersonal {
  id: string;
  proyecto_id: string;
  freelancer_id: string;
  rol_en_evento: string;
  tarifa_acordada?: number;
  estado_pago: EstadoPagoPersonal;
  notas?: string;
  created_at: string;
  updated_at: string;
  freelancer?: PersonalFreelance;
}

export type BodegaEstadoDevolucion = "pendiente" | "bueno" | "danado" | "perdido";

export interface OciItem {
  id: string;
  oci_id: string;
  descripcion: string;
  cantidad: number;
  precio_unitario_estimado: number;
  orden: number;
  bodega_item_id?: string;
  fecha_retiro?: string;
  fecha_devolucion?: string;
  estado_devolucion?: BodegaEstadoDevolucion;
  bodega_item?: BodegaItem;
}

export type BodegaItemTipo = "activo" | "consumible";

export interface BodegaItem {
  id: string;
  nombre: string;
  categoria?: string;
  tipo: BodegaItemTipo;
  stock_total: number;
  stock_minimo: number;
  sku?: string;
  foto_path?: string;
  notas?: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

export type BodegaMovimientoTipo = "entrada" | "salida" | "ajuste" | "dano" | "perdida";

export interface BodegaMovimiento {
  id: string;
  bodega_item_id: string;
  tipo: BodegaMovimientoTipo;
  cantidad: number;
  motivo?: string;
  proyecto_id?: string;
  oci_item_id?: string;
  usuario_id?: string;
  created_at: string;
  usuario?: UsuarioCrmBasico;
  proyecto?: { id: string; nombre: string };
}

export interface BodegaReserva {
  id: string;
  descripcion: string;
  cantidad: number;
  fecha_retiro?: string;
  fecha_devolucion?: string;
  estado_devolucion?: BodegaEstadoDevolucion;
  oci: { proyecto: { id: string; nombre: string; fecha_evento: string } | null } | null;
}

export interface Oci {
  id: string;
  proyecto_id: string;
  created_at: string;
  oci_items?: OciItem[];
}

export type ProveedorDocumentoTipo =
  | "dpa"
  | "resolucion_sanitaria"
  | "autorizacion_sec"
  | "otro";

export interface ProveedorDocumento {
  id: string;
  proveedor_id: string;
  tipo: ProveedorDocumentoTipo;
  archivo_path: string;
  fecha_emision?: string;
  fecha_vencimiento?: string;
  created_at: string;
}

export const PROVEEDOR_TIPOS = [
  "locales",
  "audiovisual",
  "catering",
  "decoracion",
  "registro_visual",
  "entretenimiento",
  "logistica",
  "seguridad",
  "digital",
  "otros",
] as const;

export type ProveedorTipo = (typeof PROVEEDOR_TIPOS)[number];

export const PROVEEDOR_TIPO_LABEL: Record<ProveedorTipo, string> = {
  locales: "Locales y Recintos",
  audiovisual: "Producción Audiovisual",
  catering: "Alimentos y Catering",
  decoracion: "Ambientación y Decoración",
  registro_visual: "Registro Visual",
  entretenimiento: "Entretenimiento y Animación",
  logistica: "Logística y Transporte",
  seguridad: "Seguridad y Permisos",
  digital: "Soluciones Web y Digital",
  otros: "Otros",
};

export interface Proveedor {
  id: string;
  nombre: string;
  rut?: string;
  tipo?: ProveedorTipo;
  rubro?: string;
  contacto_nombre?: string;
  email?: string;
  telefonos: string[];
  sitio_web?: string;
  direccion?: string;
  comuna?: string;
  notas?: string;
  activo: boolean;
  created_at: string;
  updated_at: string;
  proveedor_documentos?: ProveedorDocumento[];
  /** Solo presentes si quien consulta tiene permiso proveedores_bancarios. */
  banco?: string;
  tipo_cuenta?: string;
  numero_cuenta?: string;
  email_confirmacion_pago?: string;
  ficha_local?: ProveedorFichaLocal;
}

export interface ProveedorFichaLocal {
  id: string;
  proveedor_id: string;
  capacidad_aforo_banquete?: number;
  capacidad_aforo_teatro?: number;
  altura_libre_techo?: number;
  potencia_electrica_kva?: number;
  restricciones_decibeles?: number;
  plan_b_clima?: string;
  created_at: string;
  updated_at: string;
}

export type RfqEstado = "borrador" | "enviada" | "respondida" | "cerrada";

export interface RfqItem {
  id: string;
  rfq_id: string;
  // Exactamente uno de los dos: oci_item_id (pedido desde un Proyecto ya
  // contratado, con seguimiento de bodega) o ficha_tecnica_item_id (pedido
  // desde la Ficha Técnica de una Solicitud, antes de cotizar al cliente).
  oci_item_id?: string;
  ficha_tecnica_item_id?: string;
  descripcion: string;
  cantidad: number;
  precio_cotizado?: number;
  orden: number;
}

export interface Rfq {
  id: string;
  // Exactamente uno de los dos — ver RfqItem.
  proyecto_id?: string;
  cotizacion_id?: string;
  proveedor_id: string;
  estado: RfqEstado;
  mensaje?: string;
  enviada_en?: string;
  respondida_en?: string;
  notas_respuesta?: string;
  created_at: string;
  updated_at: string;
  rfq_items?: RfqItem[];
  proveedor?: Proveedor;
}

export type OrdenCompraEstado = "borrador" | "enviada" | "confirmada" | "cancelada";

export interface OcItem {
  id: string;
  oc_id: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  orden: number;
}

export interface OrdenCompra {
  id: string;
  proyecto_id: string;
  proveedor_id: string;
  rfq_id?: string;
  token: string;
  estado: OrdenCompraEstado;
  monto_total: number;
  cronograma_acceso?: string;
  clausula_penalizacion?: string;
  enviada_en?: string;
  confirmada_en?: string;
  created_at: string;
  updated_at: string;
  oc_items?: OcItem[];
  proveedor?: Proveedor;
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
  | "rfqs"
  | "ordenes_compra"
  | "bodega"
  | "personal"
  | "ficha_tecnica"
  | "facturacion"
  | "whatsapp"
  | "usuarios"
  | "portafolio"
  | "configuracion"
  | "proveedores_bancarios"
  | "pagos";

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
  comuna?: string;
  celular?: string;
  rut?: string;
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

export type PortafolioTipoMedia = "imagen" | "video";

export interface PortafolioItem {
  id: string;
  created_at: string;
  titulo: string;
  descripcion?: string;
  tipo_evento: EventoTipo;
  imagen_url: string;
  destacado: boolean;
  orden: number;
  tipo_media: PortafolioTipoMedia;
  video_url?: string;
}

export interface HeroSlide {
  id: string;
  imagen_path: string;
  titulo: string;
  script?: string;
  descripcion: string;
  flip: boolean;
  orden: number;
  activo: boolean;
  created_at: string;
  updated_at: string;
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
  hora_inicio: string;
  hora_termino: string;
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

export interface RedesSociales {
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  youtube?: string;
  linkedin?: string;
}

export interface HorarioAtencion {
  comercial: { dias: string; horario: string }[];
  eventos: string;
}

export interface RepresentanteLegal {
  nombre: string;
  rut: string;
  profesion?: string;
  direccion?: string;
  comuna?: string;
  provincia?: string;
  region?: string;
}

export interface CuentaBancaria {
  banco: string;
  tipoCuenta: string;
  numeroCuenta: string;
  emailTransferencias?: string;
}

export interface ConfiguracionSitio {
  id: number;
  logo_claro_path?: string;
  logo_oscuro_path?: string;
  paleta_preset: string;
  paleta_custom?: { primary: string; secondary: string; accent: string } | null;
  nombre_comercial: string;
  razon_social?: string;
  rut?: string;
  direccion?: string;
  comuna?: string;
  telefono?: string;
  email_contacto?: string;
  redes_sociales: RedesSociales;
  representantes_legales: RepresentanteLegal[];
  cuentas_bancarias: CuentaBancaria[];
  max_eventos_por_dia: number;
  horario_atencion: HorarioAtencion;
  whatsapp_numeros_notificacion: string[];
  bot_pausado_global: boolean;
  updated_at: string;
}

export type WhatsappModo = "humano" | "agente_ia";

export interface WhatsappConversacion {
  id: string;
  cliente_id?: string;
  telefono_cliente: string;
  nombre_contacto?: string;
  modo: WhatsappModo;
  ultima_entrada_cliente_en?: string;
  asignado_a?: string;
  leido: boolean;
  created_at: string;
  updated_at: string;
  bot_datos_recopilados: Record<string, unknown>;
  bot_fallos_consecutivos: number;
  bot_recordatorio_enviado_en?: string;
}

export type WhatsappDireccion = "entrante" | "saliente";
export type WhatsappTipoMensaje =
  | "texto"
  | "imagen"
  | "documento"
  | "audio"
  | "video"
  | "ubicacion"
  | "plantilla"
  | "otro"
  | "contacto";
export type WhatsappEstadoEntrega = "enviado" | "entregado" | "leido" | "fallido";

export interface WhatsappMensaje {
  id: string;
  conversacion_id: string;
  wa_message_id?: string;
  direccion: WhatsappDireccion;
  tipo: WhatsappTipoMensaje;
  contenido?: string;
  media_path?: string;
  media_mime_type?: string;
  estado_entrega?: WhatsappEstadoEntrega;
  enviado_por?: string;
  created_at: string;
  /** URL firmada de Storage, generada al cargar la página — no existe en la tabla. */
  mediaUrl?: string;
}

export type WhatsappPlantillaEstado = "pendiente" | "aprobada" | "rechazada";

export interface WhatsappPlantilla {
  id: string;
  nombre: string;
  idioma: string;
  categoria?: string;
  estado_aprobacion: WhatsappPlantillaEstado;
  cuerpo: string;
  variables: string[];
  created_at: string;
  updated_at: string;
}

export interface DiaBloqueado {
  id: string;
  fecha: string; // ISO date string (YYYY-MM-DD)
  motivo?: string;
  created_at: string;
  created_by?: string;
}

