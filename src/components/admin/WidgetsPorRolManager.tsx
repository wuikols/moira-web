"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import WidgetsPorRolMatrix from "./WidgetsPorRolMatrix";
import type { Rol } from "@/types";

interface WidgetRolRow {
  id: string;
  rol_id: string;
  widget_id: string;
  visible_default: boolean;
  orden_default: number;
}

export default function WidgetsPorRolManager({
  roles,
  widgetsPorRolIniciales,
}: {
  roles: Rol[];
  widgetsPorRolIniciales: WidgetRolRow[];
}) {
  const [rolSeleccionado, setRolSeleccionado] = useState<Rol | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Widgets del Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Elige qué widgets vienen habilitados por defecto para cada rol — el permiso sobre el
          recurso sigue siendo el filtro final (sin permiso, el widget nunca se muestra, aunque
          esté marcado acá). Cada usuario puede ajustar los suyos después desde su Dashboard.
        </p>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Rol
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Descripción
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {roles.map((rol) => (
              <tr
                key={rol.id}
                onClick={() => setRolSeleccionado(rol)}
                className={cn(
                  "cursor-pointer transition-colors hover:bg-muted/50",
                  rolSeleccionado?.id === rol.id && "bg-primary/5"
                )}
              >
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{rol.nombre}</span>
                    {rol.es_admin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary">
                        <ShieldCheck className="h-3 w-3" /> Administrador
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">{rol.descripcion || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rolSeleccionado && (
        <WidgetsPorRolMatrix
          key={rolSeleccionado.id}
          rol={rolSeleccionado}
          widgetsDelRol={widgetsPorRolIniciales.filter((w) => w.rol_id === rolSeleccionado.id)}
        />
      )}
    </div>
  );
}
