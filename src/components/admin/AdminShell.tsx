"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminRealtimeNotifier from "@/components/admin/AdminRealtimeNotifier";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";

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
  usuario: {
    nombre: string;
    email: string;
    avatarUrl: string | null;
    rol: string;
  };
  children: React.ReactNode;
}

export default function AdminShell({ permisos, badges, esAdmin, usuario, children }: Props) {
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

  return (
    <div className="flex min-h-[100dvh] bg-muted">
      {(permisos.leads || permisos.proyectos || permisos.proveedores || permisos.whatsapp) && (
        <AdminRealtimeNotifier />
      )}

      {/* Sidebar de escritorio: fijo, colapsable a solo iconos */}
      <div className="hidden md:block">
        <AdminSidebar
          permisos={permisos}
          badges={badges}
          esAdmin={esAdmin}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
        />
      </div>

      {/* Sidebar móvil: panel deslizable controlado por el botón del header */}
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

      <div className="flex flex-1 flex-col min-w-0">
        <AdminHeader
          nombre={usuario.nombre}
          email={usuario.email}
          avatarUrl={usuario.avatarUrl}
          rol={usuario.rol}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-6 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
