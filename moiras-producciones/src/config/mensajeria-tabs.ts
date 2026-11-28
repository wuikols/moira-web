import { Mail, type LucideIcon } from "lucide-react";

export type MensajeriaClave = "mensajes-web";

export interface MensajeriaTab {
  clave: MensajeriaClave;
  href: string;
  label: string;
  icon: LucideIcon;
}

export const MENSAJERIA_TABS: MensajeriaTab[] = [
  { clave: "mensajes-web", href: "/admin/mensajeria/mensajes-web", label: "Mensajes web", icon: Mail },
];
