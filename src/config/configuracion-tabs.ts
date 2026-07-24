import {
  Palette,
  ImageIcon,
  GalleryHorizontal,
  Users,
  ShieldCheck,
  MessageCircle,
  LayoutDashboard,
  type LucideIcon,
} from "lucide-react";

export interface ConfiguracionTab {
  clave: "sitio" | "portafolio" | "slider" | "usuarios" | "roles" | "whatsapp" | "widgets";
  href: string;
  label: string;
  icon: LucideIcon;
  /** Si se omite, la pestaña es visible para cualquiera con acceso a Configuración. */
  soloAdmin?: boolean;
}

export const CONFIGURACION_TABS: ConfiguracionTab[] = [
  { clave: "sitio", href: "/admin/configuracion/sitio", label: "Empresa y sitio", icon: Palette, soloAdmin: true },
  { clave: "portafolio", href: "/admin/portafolio", label: "Portafolio", icon: ImageIcon, soloAdmin: true },
  { clave: "slider", href: "/admin/slider", label: "Slider de inicio", icon: GalleryHorizontal, soloAdmin: true },
  { clave: "usuarios", href: "/admin/configuracion/usuarios", label: "Usuarios", icon: Users, soloAdmin: true },
  { clave: "roles", href: "/admin/configuracion/roles", label: "Roles y permisos", icon: ShieldCheck, soloAdmin: true },
  { clave: "widgets", href: "/admin/configuracion/widgets", label: "Widgets del Dashboard", icon: LayoutDashboard, soloAdmin: true },
  { clave: "whatsapp", href: "/admin/configuracion/whatsapp", label: "WhatsApp", icon: MessageCircle, soloAdmin: true },
];
