import {
  FilePlus,
  FileText,
  FileSignature,
  Send,
  CheckCircle2,
  XCircle,
  Mail,
  ShoppingCart,
  MessageCircle,
  MessageCircleWarning,
  Circle,
  type LucideIcon,
} from "lucide-react";

export interface ActividadTipoMeta {
  label: string;
  icon: LucideIcon;
  color: string;
}

/** Fuente única de verdad para label/ícono/color por tipo de `actividades` — usado por
 * ActividadTimeline (historial completo de un registro) y NotificacionesCampana (bandeja global). */
export const TIPOS_ACTIVIDAD: Record<string, ActividadTipoMeta> = {
  lead_creado: { label: "Solicitud recibida desde el sitio", icon: FilePlus, color: "text-accent" },
  lead_creado_manual: { label: "Solicitud creada manualmente por el equipo", icon: FilePlus, color: "text-accent" },
  lead_editado: { label: "Solicitud editada", icon: FileText, color: "text-primary" },
  lead_eliminado: { label: "Solicitud eliminada (no real o spam)", icon: XCircle, color: "text-destructive" },
  lead_eliminado_forzado: { label: "Solicitud eliminada por el Administrador (borrado forzado)", icon: XCircle, color: "text-destructive" },
  cliente_eliminado_forzado: { label: "Cliente eliminado por el Administrador (borrado forzado)", icon: XCircle, color: "text-destructive" },
  propuesta_enviada: { label: "Cotización enviada al cliente", icon: Send, color: "text-primary" },
  propuesta_vista: { label: "El cliente abrió la cotización", icon: Mail, color: "text-secondary" },
  propuesta_aprobada: { label: "Cotización aprobada por el cliente", icon: CheckCircle2, color: "text-success" },
  propuesta_rechazada: { label: "Cotización rechazada por el cliente", icon: XCircle, color: "text-destructive" },
  propuesta_copia_enviada: { label: "Copia de la cotización aprobada enviada por correo", icon: Mail, color: "text-secondary" },
  ficha_tecnica_creada: { label: "Ficha Técnica del Evento iniciada", icon: FilePlus, color: "text-accent" },
  ficha_tecnica_items_actualizados: { label: "Ítems de la Ficha Técnica del Evento actualizados", icon: FileText, color: "text-primary" },
  contrato_generado: { label: "Contrato generado y enviado", icon: FileText, color: "text-primary" },
  contrato_firmado: { label: "Contrato firmado electrónicamente", icon: FileSignature, color: "text-success" },
  contrato_copia_enviada: { label: "Copia del contrato firmado enviada por correo", icon: Mail, color: "text-secondary" },
  contrato_eliminado: { label: "Contrato eliminado por el Administrador", icon: XCircle, color: "text-destructive" },
  rfq_enviada: { label: "Solicitud de cotización enviada a proveedor", icon: Send, color: "text-primary" },
  orden_compra_enviada: { label: "Orden de compra enviada a proveedor", icon: ShoppingCart, color: "text-primary" },
  mensaje_whatsapp: { label: "Mensaje de WhatsApp", icon: MessageCircle, color: "text-success" },
  whatsapp_bot_escalado: { label: "Bot escaló a humano", icon: MessageCircleWarning, color: "text-secondary" },
};

export const ACTIVIDAD_TIPO_DEFAULT: ActividadTipoMeta = {
  label: "",
  icon: Circle,
  color: "text-muted-foreground",
};

export function metaActividad(tipo: string): ActividadTipoMeta {
  const meta = TIPOS_ACTIVIDAD[tipo];
  if (meta) return meta;
  return { ...ACTIVIDAD_TIPO_DEFAULT, label: tipo.replaceAll("_", " ") };
}
