import { Mail, MessageCircle, MessageSquare, Camera, type LucideIcon } from "lucide-react";

export type MensajeriaClave = "mensajes-web" | "whatsapp" | "messenger" | "instagram";

export interface MensajeriaTab {
  clave: MensajeriaClave;
  href: string;
  label: string;
  icon: LucideIcon;
  /** Sin integración construida todavía — se muestra pero no es clickeable. */
  disabled?: boolean;
}

export const MENSAJERIA_TABS: MensajeriaTab[] = [
  { clave: "mensajes-web", href: "/admin/mensajeria/mensajes-web", label: "Mensajes web", icon: Mail },
  { clave: "whatsapp", href: "/admin/mensajeria/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { clave: "messenger", href: "#", label: "Messenger", icon: MessageSquare, disabled: true },
  { clave: "instagram", href: "#", label: "Instagram", icon: Camera, disabled: true },
];
