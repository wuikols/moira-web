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
  Circle,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export interface Actividad {
  id: string;
  tipo: string;
  actor_tipo?: string;
  datos: Record<string, unknown>;
  created_at: string;
}

const TIPOS: Record<string, { label: string; icon: typeof Circle; color: string }> = {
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
};

/**
 * Línea de tiempo de la tabla `actividades` — el registro inmutable que las
 * fases 2-4 ya venían escribiendo y que recién ahora se muestra en la UI.
 */
export default function ActividadTimeline({ actividades }: { actividades: Actividad[] }) {
  if (actividades.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        Sin actividad registrada todavía.
      </p>
    );
  }

  return (
    <ol className="relative flex flex-col gap-0">
      {actividades.map((a, i) => {
        const meta = TIPOS[a.tipo] ?? { label: a.tipo.replaceAll("_", " "), icon: Circle, color: "text-muted-foreground" };
        const Icono = meta.icon;
        return (
          <li key={a.id} className="relative flex gap-3 pb-6 last:pb-0">
            {i < actividades.length - 1 && (
              <span className="absolute left-[15px] top-8 bottom-0 w-px bg-border" aria-hidden />
            )}
            <span className={`h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 ${meta.color}`}>
              <Icono className="h-4 w-4" />
            </span>
            <div className="pt-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{meta.label}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(a.created_at)}
                {a.actor_tipo === "cliente" && " · por el cliente"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
