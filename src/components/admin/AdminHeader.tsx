"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { LogOut, ChevronDown, Menu, ChevronsLeft, ChevronsRight, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AdminBreadcrumbs from "./AdminBreadcrumbs";
import BusquedaGlobal from "./BusquedaGlobal";
import NotificacionesCampana from "./NotificacionesCampana";
import ThemeToggle from "@/components/layout/ThemeToggle";
import type { ActividadConHref } from "@/lib/crm/notificaciones";
import PerfilModal from "./PerfilModal";
import { useState } from "react";

interface Props {
  nombre: string;
  email: string;
  avatarUrl: string | null;
  rol: string;
  notificacionesIniciales: ActividadConHref[];
  onMenuClick?: () => void;
  /** Colapsar/expandir el sidebar de escritorio — el control vive acá,
   * junto a las migas de pan, para dejarle todo el espacio al logo en su
   * propia celda (Etapa D9, feedback del cliente 2026-07-12). Ausente en
   * el header móvil, que no tiene concepto de sidebar colapsable. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function AdminHeader({
  nombre,
  email,
  avatarUrl,
  rol,
  notificacionesIniciales,
  onMenuClick,
  collapsed,
  onToggleCollapse,
}: Props) {
  const router = useRouter();
  const [modalPerfilAbierto, setModalPerfilAbierto] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  return (
    <header className="h-16 shrink-0 border-b border-border bg-card px-4 md:px-6 flex items-center gap-2">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Abrir menú"
        className="md:hidden p-2 -ml-2 rounded-lg text-foreground hover:bg-muted transition-colors"
      >
        <Menu className="h-5 w-5" />
      </button>

      {onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
          className="hidden md:flex p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      )}

      <AdminBreadcrumbs />

      <div className="flex-1 flex justify-end px-4">
        <BusquedaGlobal />
      </div>

      <NotificacionesCampana notificacionesIniciales={notificacionesIniciales} />
      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 outline-none hover:bg-muted transition-colors">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={nombre}
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
              {iniciales(nombre)}
            </div>
          )}
          <div className="hidden sm:flex flex-col items-start leading-tight">
            <span className="text-sm font-semibold text-foreground">{nombre}</span>
            <span className="text-xs text-muted-foreground">{rol}</span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">{nombre}</span>
                <span className="text-xs font-normal text-muted-foreground">{email}</span>
              </div>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={(e) => {
            e.preventDefault();
            // Retrasar la apertura del modal para permitir que el menú desplegable 
            // inicie su cierre sin generar conflictos de 'pointer-events'
            setTimeout(() => setModalPerfilAbierto(true), 100);
          }}>
            <User className="h-4 w-4 mr-2" />
            Mi Perfil
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleSignOut} variant="destructive">
            <LogOut className="h-4 w-4 mr-2" />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <PerfilModal open={modalPerfilAbierto} onOpenChange={setModalPerfilAbierto} />
    </header>
  );
}
