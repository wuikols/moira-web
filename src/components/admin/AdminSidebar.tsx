"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  ImageIcon,
  LogOut,
  ExternalLink,
  Users,
  Mail,
  Settings,
  Briefcase,
  Truck,
  MessageCircle,
  Palette,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Calendar,
  Package,
  GalleryHorizontal,
  Users2,
  ShieldCheck,
  Contact,
} from "lucide-react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import Logo from "@/components/layout/Logo";

const NAV_PRINCIPAL: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  recurso: "leads" | "proyectos" | "proveedores" | "whatsapp" | "bodega" | "personal" | "clientes" | null;
  badgeKey?: "cotizaciones" | "mensajes" | "whatsapp";
}[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, recurso: null },
  { href: "/admin/agenda", label: "Agenda", icon: Calendar, recurso: "proyectos" },
  { href: "/admin/cotizaciones", label: "Solicitudes", icon: FileText, recurso: "leads", badgeKey: "cotizaciones" },
  { href: "/admin/clientes", label: "Clientes", icon: Contact, recurso: "clientes" },
  { href: "/admin/mensajes", label: "Mensajes", icon: Mail, recurso: "leads", badgeKey: "mensajes" },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle, recurso: "whatsapp", badgeKey: "whatsapp" },
  { href: "/admin/proyectos", label: "Proyectos", icon: Briefcase, recurso: "proyectos" },
  { href: "/admin/proveedores", label: "Proveedores", icon: Truck, recurso: "proveedores" },
  { href: "/admin/bodega", label: "Bodega", icon: Package, recurso: "bodega" },
  { href: "/admin/personal", label: "Personal freelance", icon: Users2, recurso: "personal" },
];

const NAV_AJUSTES = [
  { href: "/admin/configuracion/sitio", label: "Empresa y sitio", icon: Palette },
  { href: "/admin/portafolio", label: "Portafolio", icon: ImageIcon },
  { href: "/admin/slider", label: "Slider de inicio", icon: GalleryHorizontal },
  { href: "/admin/configuracion/usuarios", label: "Usuarios", icon: Users },
  { href: "/admin/configuracion/roles", label: "Roles y permisos", icon: ShieldCheck },
];

interface Props {
  permisos: {
    leads: boolean;
    proyectos: boolean;
    proveedores: boolean;
    whatsapp: boolean;
    bodega: boolean;
    personal: boolean;
    clientes: boolean;
  };
  badges?: {
    cotizaciones: number;
    mensajes: number;
    whatsapp: number;
  };
  esAdmin: boolean;
  /** Modo solo-iconos (rail angosto). Solo tiene sentido en escritorio. */
  collapsed?: boolean;
  /** Si se pasa, muestra el botón de colapsar/expandir junto al logo. */
  onToggleCollapse?: () => void;
  /** Se llama al hacer clic en cualquier link — usado para cerrar el drawer móvil. */
  onNavigate?: () => void;
}

export default function AdminSidebar({
  permisos,
  badges,
  esAdmin,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const ajustesActivos = NAV_AJUSTES.some((item) => pathname.startsWith(item.href));
  const [ajustesAbierto, setAjustesAbierto] = useState(ajustesActivos);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  const navVisible = NAV_PRINCIPAL.filter(
    (item) => item.recurso === null || permisos[item.recurso]
  );

  // En modo colapsado el submenú "Ajustes" no tiene sentido (no hay espacio
  // para desplegarlo), así que sus items se muestran planos, como iconos
  // sueltos junto al resto de la navegación principal.
  const ajustesPlano = collapsed && esAdmin;

  return (
    <aside
      className={cn(
        "flex flex-col min-h-[100dvh] bg-card text-card-foreground border-r border-border shrink-0 transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-56"
      )}
    >
      {/* Logo + toggle de colapsar (solo escritorio) */}
      <div
        className={cn(
          "flex items-center border-b border-border py-6",
          collapsed ? "justify-center px-2" : "justify-between px-6"
        )}
      >
        <Link href="/admin" className="flex items-center leading-none min-w-0">
          {collapsed ? (
            <Image
              src="/images/Favicon.png"
              alt="Moiras Producciones"
              width={40}
              height={40}
              className="h-8 w-8"
            />
          ) : (
            <Logo className="h-16" />
          )}
        </Link>
        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Contraer menú"
            className="p-1.5 rounded-lg text-muted-foreground/70 hover:bg-muted hover:text-foreground transition-colors shrink-0"
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {onToggleCollapse && collapsed && (
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Expandir menú"
          className="mx-auto mt-3 p-1.5 rounded-lg text-muted-foreground/70 hover:bg-muted hover:text-foreground transition-colors"
        >
          <ChevronsRight className="h-4 w-4" />
        </button>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {!collapsed && (
          <span className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-primary uppercase">
            Admin
          </span>
        )}
        {navVisible.map(({ href, label, icon: Icon, exact, badgeKey }) => {
          const isActive = exact ? pathname === href : pathname.startsWith(href);
          const cantidad = badgeKey ? badges?.[badgeKey] ?? 0 : 0;
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
              className={cn(
                "relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span className="relative shrink-0">
                <Icon className="h-4 w-4" />
                {collapsed && cantidad > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 h-2 w-2 rounded-full bg-primary" />
                )}
              </span>
              {!collapsed && (
                <span className="flex-1 flex items-center justify-between gap-2">
                  {label}
                  {cantidad > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                      {cantidad > 99 ? "99+" : cantidad}
                    </span>
                  )}
                </span>
              )}
            </Link>
          );
        })}

        {esAdmin && !collapsed && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setAjustesAbierto((v) => !v)}
              className={cn(
                "flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                ajustesActivos
                  ? "text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">Ajustes</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  ajustesAbierto && "rotate-180"
                )}
              />
            </button>

            {ajustesAbierto && (
              <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-border pl-3">
                {NAV_AJUSTES.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary/20 text-primary"
                          : "text-muted-foreground/80 hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {ajustesPlano && (
          <div className="mt-2 flex flex-col gap-1">
            {NAV_AJUSTES.map(({ href, label, icon: Icon }) => {
              const isActive = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center justify-center px-0 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/20 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-border flex flex-col gap-2">
        <Link
          href="/"
          target="_blank"
          title={collapsed ? "Ver sitio" : undefined}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground/70 hover:text-foreground transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          {!collapsed && "Ver sitio"}
        </Link>
        <button
          onClick={handleSignOut}
          title={collapsed ? "Cerrar sesión" : undefined}
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground/70 hover:text-destructive transition-colors",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && "Cerrar sesión"}
        </button>
      </div>
    </aside>
  );
}
