import {
  User,
  Palette,
  ImageIcon,
  GalleryHorizontal,
  Users,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface ConfiguracionTab {
  clave: "perfil" | "sitio" | "portafolio" | "slider" | "usuarios" | "roles";
  href: string;
  label: string;
  icon: LucideIcon;
  /** Si se omite, la pestaña es visible para cualquiera con acceso a Configuración. */
  soloAdmin?: boolean;
}

export const CONFIGURACION_TABS: ConfiguracionTab[] = [
  { clave: "perfil", href: "/admin/configuracion/perfil", label: "Mi Perfil", icon: User },
  { clave: "sitio", href: "/admin/configuracion/sitio", label: "Empresa y sitio", icon: Palette, soloAdmin: true },
  { clave: "portafolio", href: "/admin/portafolio", label: "Portafolio", icon: ImageIcon, soloAdmin: true },
  { clave: "slider", href: "/admin/slider", label: "Slider de inicio", icon: GalleryHorizontal, soloAdmin: true },
  { clave: "usuarios", href: "/admin/configuracion/usuarios", label: "Usuarios", icon: Users, soloAdmin: true },
  { clave: "roles", href: "/admin/configuracion/roles", label: "Roles y permisos", icon: ShieldCheck, soloAdmin: true },
];
