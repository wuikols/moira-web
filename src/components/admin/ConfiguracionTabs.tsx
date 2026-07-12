"use client";

import Link from "next/link";
import { CONFIGURACION_TABS, type ConfiguracionTab } from "@/config/configuracion-tabs";
import { cn } from "@/lib/utils";

interface Props {
  activa: ConfiguracionTab["clave"];
  esAdmin: boolean;
}

/**
 * Barra de pestañas compartida por las 6 pantallas de Configuración
 * (Etapa D9, decisión #9). No mueve ninguna URL existente — cada pantalla
 * sigue viviendo en su ruta de siempre, esto es solo una navegación visual
 * común montada en el encabezado de cada una.
 */
export default function ConfiguracionTabs({ activa, esAdmin }: Props) {
  const tabs = CONFIGURACION_TABS.filter((t) => !t.soloAdmin || esAdmin);

  return (
    <div className="flex items-center gap-1 border-b border-border mb-6 overflow-x-auto">
      {tabs.map((tab) => (
        <Link
          key={tab.clave}
          href={tab.href}
          className={cn(
            "flex items-center gap-2 px-3 py-2.5 text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors",
            activa === tab.clave
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <tab.icon className="h-4 w-4" />
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
