"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminLogoCell from "@/components/admin/AdminLogoCell";
import AdminRealtimeNotifier from "@/components/admin/AdminRealtimeNotifier";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ActividadConHref } from "@/lib/crm/notificaciones";
import { HEADER_ALTO_PX, SIDEBAR_ANCHO_EXPANDIDO_PX, SIDEBAR_ANCHO_COLAPSADO_PX } from "@/config/layout";

const COLLAPSE_STORAGE_KEY = "admin_sidebar_collapsed";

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
  notificacionesIniciales: ActividadConHref[];
  usuario: {
    nombre: string;
    email: string;
    avatarUrl: string | null;
    rol: string;
  };
  currentUserId: string;
  children: React.ReactNode;
}

export default function AdminShell({ permisos, badges, esAdmin, notificacionesIniciales, usuario, currentUserId, children }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1");
    } catch {}
  }, []);

  function toggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  }

  const anchoSidebar = collapsed ? SIDEBAR_ANCHO_COLAPSADO_PX : SIDEBAR_ANCHO_EXPANDIDO_PX;

  return (
    <div className="min-h-[100dvh] bg-muted">
      {(permisos.leads || permisos.proyectos || permisos.proveedores || permisos.whatsapp) && (
        <AdminRealtimeNotifier currentUserId={currentUserId} />
      )}

      {/* Escritorio: grid 2x2 — logo encajado en la intersección
          header+sidebar (Etapa D9, decisión #3). El alto del header y el
          ancho del sidebar vienen de la misma fuente (config/layout.ts) que
          usan AdminLogoCell/AdminSidebar, para que las celdas siempre calcen. */}
      <div
        className="hidden md:grid h-[100dvh] overflow-hidden"
        style={{
          gridTemplateColumns: `${anchoSidebar}px 1fr`,
          gridTemplateRows: `${HEADER_ALTO_PX}px 1fr`,
        }}
      >
        <div className="border-r border-b border-border bg-card transition-[width] duration-200 overflow-hidden">
          <AdminLogoCell collapsed={collapsed} />
        </div>
        <AdminHeader
          nombre={usuario.nombre}
          email={usuario.email}
          avatarUrl={usuario.avatarUrl}
          rol={usuario.rol}
          notificacionesIniciales={notificacionesIniciales}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />
        <div className="overflow-y-auto">
          <AdminSidebar permisos={permisos} badges={badges} collapsed={collapsed} ocultarLogo esAdmin={esAdmin} />
        </div>
        <main className="overflow-auto p-6 md:p-8">{children}</main>
      </div>

      {/* Móvil: flex + drawer deslizable, mecanismo sin cambios */}
      <div className="flex flex-col md:hidden min-h-[100dvh]">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-64 border-none bg-card p-0">
            <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
            <AdminSidebar
              permisos={permisos}
              badges={badges}
              esAdmin={esAdmin}
              onNavigate={() => setMobileOpen(false)}
            />
          </SheetContent>
        </Sheet>

        <AdminHeader
          nombre={usuario.nombre}
          email={usuario.email}
          avatarUrl={usuario.avatarUrl}
          rol={usuario.rol}
          notificacionesIniciales={notificacionesIniciales}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
