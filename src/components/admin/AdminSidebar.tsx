"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  LogOut,
  ExternalLink,
  Briefcase,
  Truck,
  MessageCircle,
  Settings,
  Calendar,
  Package,
  Users2,
  Contact,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import Logo from "@/components/layout/Logo";

type Seccion = "Ventas" | "Operación" | "Recursos";

type Recurso = "leads" | "proyectos" | "proveedores" | "whatsapp" | "bodega" | "personal" | "clientes";

const NAV_PRINCIPAL: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  /** Un array pide que el usuario tenga AL MENOS UNO de esos permisos (ítems
   *  que agrupan varias secciones, como Mensajería). */
  recurso: Recurso | Recurso[] | null;
  /** Para resaltar el ítem activo aunque la ruta real tenga varias sub-rutas
   *  (ej. Mensajería agrupa /mensajeria/mensajes-web y /mensajeria/whatsapp). */
  matchPrefix?: string;
  badgeKey?: "cotizaciones" | "mensajeria";
  seccion: Seccion | null;
}[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, recurso: null, seccion: null },
  { href: "/admin/cotizaciones", label: "Solicitudes", icon: FileText, recurso: "leads", badgeKey: "cotizaciones", seccion: "Ventas" },
  { href: "/admin/clientes", label: "Clientes", icon: Contact, recurso: "clientes", seccion: "Ventas" },
  {
    href: "/admin/mensajeria/mensajes-web",
    label: "Mensajería",
    icon: MessageCircle,
    recurso: ["leads", "whatsapp"],
    matchPrefix: "/admin/mensajeria",
    badgeKey: "mensajeria",
    seccion: "Ventas",
  },
  { href: "/admin/agenda", label: "Agenda", icon: Calendar, recurso: "proyectos", seccion: "Operación" },
  { href: "/admin/proyectos", label: "Proyectos", icon: Briefcase, recurso: "proyectos", seccion: "Operación" },
  { href: "/admin/bodega", label: "Bodega", icon: Package, recurso: "bodega", seccion: "Operación" },
  { href: "/admin/proveedores", label: "Proveedores", icon: Truck, recurso: "proveedores", seccion: "Recursos" },
  { href: "/admin/personal", label: "Personal freelance", icon: Users2, recurso: "personal", seccion: "Recursos" },
];

const SECCIONES_ORDEN: Seccion[] = ["Ventas", "Operación", "Recursos"];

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
    mensajeria: number;
  };
  esAdmin?: boolean;
  /** Modo solo-iconos (rail angosto). Solo tiene sentido en escritorio. */
  collapsed?: boolean;
  /** El logo vive en AdminLogoCell (grid de escritorio) — en el drawer
   * móvil (Sheet) no hay grid, así que este componente sigue mostrando su
   * propio logo salvo que se le pida explícitamente ocultarlo. */
  ocultarLogo?: boolean;
  /** Se llama al hacer clic en cualquier link — usado para cerrar el drawer móvil. */
  onNavigate?: () => void;
}

export default function AdminSidebar({
  permisos,
  badges,
  esAdmin = false,
  collapsed = false,
  ocultarLogo = false,
  onNavigate,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  const navVisible = NAV_PRINCIPAL.filter((item) => {
    if (item.recurso === null) return true;
    if (Array.isArray(item.recurso)) return item.recurso.some((r) => permisos[r]);
    return permisos[item.recurso];
  });
  const dashboard = navVisible.find((item) => item.seccion === null);
  const configuracionActiva = pathname.startsWith("/admin/configuracion") || pathname.startsWith("/admin/portafolio") || pathname.startsWith("/admin/slider");

  return (
    <aside
      className={cn(
        "flex flex-col bg-card text-card-foreground shrink-0 transition-[width] duration-200",
        "border-r border-border",
        ocultarLogo ? "h-full" : "min-h-[100dvh]",
        collapsed ? "w-[68px]" : "w-56"
      )}
    >
      {!ocultarLogo && (
        <div className="flex items-center justify-between border-b border-border py-6 px-6">
          <Link href="/admin" className="flex items-center leading-none min-w-0">
            {collapsed ? (
              <Image src="/images/Favicon.png" alt="Moiras Producciones" width={40} height={40} className="h-8 w-8" />
            ) : (
              <Logo className="h-10" />
            )}
          </Link>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1 overflow-y-auto">
        {dashboard && (
          <Link
            key={dashboard.href}
            href={dashboard.href}
            title={collapsed ? dashboard.label : undefined}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-2",
              collapsed && "justify-center px-0",
              pathname === dashboard.href
                ? "bg-primary/20 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <dashboard.icon className="h-4 w-4 shrink-0" />
            {!collapsed && dashboard.label}
          </Link>
        )}

        {SECCIONES_ORDEN.map((seccion) => {
          const items = navVisible.filter((item) => item.seccion === seccion);
          if (items.length === 0) return null;
          return (
            <div key={seccion} className="mb-2">
              {!collapsed && (
                <span className="block px-3 pb-1 pt-2 text-[10px] font-semibold tracking-[0.2em] text-muted-foreground/70 uppercase">
                  {seccion}
                </span>
              )}
              {items.map(({ href, label, icon: Icon, exact, badgeKey, matchPrefix }) => {
                const isActive = exact ? pathname === href : pathname.startsWith(matchPrefix ?? href);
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
            </div>
          );
        })}

        {/* Configuración — un solo ítem, visible solo para Administrador */}
        {esAdmin && (
          <Link
            href="/admin/configuracion/sitio"
            title={collapsed ? "Configuración" : undefined}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mt-2",
              collapsed && "justify-center px-0",
              configuracionActiva
                ? "bg-primary/20 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && "Configuración"}
          </Link>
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
