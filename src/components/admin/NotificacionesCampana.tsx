"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { metaActividad } from "@/config/actividad-tipos";
import type { ActividadConHref } from "@/lib/crm/notificaciones";

const STORAGE_KEY = "admin_notif_vistas_hasta";

export default function NotificacionesCampana({
  notificacionesIniciales,
}: {
  notificacionesIniciales: ActividadConHref[];
}) {
  const [items, setItems] = useState(notificacionesIniciales);
  const [vistasHasta, setVistasHasta] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [hayMas, setHayMas] = useState(notificacionesIniciales.length >= 20);

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        setVistasHasta(guardado);
      } else {
        // Usuario nuevo en este navegador — evita mostrar todo el backlog
        // como "no leído" apenas entra.
        const ahora = new Date().toISOString();
        localStorage.setItem(STORAGE_KEY, ahora);
        setVistasHasta(ahora);
      }
    } catch {}
  }, []);

  useEffect(() => {
    setItems(notificacionesIniciales);
    setHayMas(notificacionesIniciales.length >= 20);
  }, [notificacionesIniciales]);

  const noLeidas = vistasHasta ? items.filter((n) => n.created_at > vistasHasta).length : 0;

  function handleOpenChange(open: boolean) {
    setAbierto(open);
    if (open) {
      const ahora = new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_KEY, ahora);
      } catch {}
      setVistasHasta(ahora);
    }
  }

  async function cargarMas() {
    const ultimo = items[items.length - 1];
    if (!ultimo) return;
    setCargandoMas(true);
    try {
      const res = await fetch(`/api/admin/actividades/recientes?before=${encodeURIComponent(ultimo.created_at)}`);
      if (!res.ok) return;
      const { data } = await res.json();
      setItems((prev) => [...prev, ...data]);
      setHayMas((data?.length ?? 0) >= 20);
    } finally {
      setCargandoMas(false);
    }
  }

  return (
    <DropdownMenu open={abierto} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger className="relative p-2 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors outline-none">
        <Bell className="h-4.5 w-4.5" />
        {noLeidas > 0 && (
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-primary" />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="px-4 py-3 border-b border-border">
          <p className="text-sm font-semibold text-foreground">Notificaciones</p>
        </div>
        {items.length === 0 ? (
          <p className="px-4 py-8 text-sm text-muted-foreground text-center">
            No hay notificaciones todavía.
          </p>
        ) : (
          <ul className="max-h-96 overflow-y-auto divide-y divide-border">
            {items.map((n) => {
              const meta = metaActividad(n.tipo);
              const Icono = meta.icon;
              const esNueva = vistasHasta ? n.created_at > vistasHasta : false;
              return (
                <li key={n.id}>
                  <Link
                    href={n.href}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                  >
                    <span className={`h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 ${meta.color}`}>
                      <Icono className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-foreground leading-snug">{meta.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(n.created_at)}</p>
                    </div>
                    {esNueva && <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {hayMas && (
          <div className="p-2 border-t border-border">
            <Button variant="ghost" size="sm" className="w-full" onClick={cargarMas} disabled={cargandoMas}>
              {cargandoMas ? "Cargando..." : "Cargar más"}
            </Button>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
