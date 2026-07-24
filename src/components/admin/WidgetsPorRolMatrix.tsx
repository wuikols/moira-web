"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DASHBOARD_WIDGETS, type DashboardWidgetId } from "@/config/dashboard-widgets";
import type { Rol } from "@/types";

interface WidgetRolRow {
  widget_id: string;
  visible_default: boolean;
}

export default function WidgetsPorRolMatrix({
  rol,
  widgetsDelRol,
}: {
  rol: Rol;
  widgetsDelRol: WidgetRolRow[];
}) {
  const router = useRouter();
  const mapaInicial = new Map(widgetsDelRol.map((w) => [w.widget_id, w.visible_default]));

  // Sin fila guardada todavía para un widget, el default es visible=true —
  // mismo fallback que resolverWidgetsVisibles usa en el Dashboard.
  const [visibles, setVisibles] = useState<Map<DashboardWidgetId, boolean>>(
    () => new Map(DASHBOARD_WIDGETS.map((w) => [w.id, mapaInicial.get(w.id) ?? true]))
  );
  const [guardando, setGuardando] = useState(false);

  function toggle(id: DashboardWidgetId) {
    setVisibles((prev) => {
      const next = new Map(prev);
      next.set(id, !next.get(id));
      return next;
    });
  }

  const gruposOrdenados = Array.from(new Set(DASHBOARD_WIDGETS.map((w) => w.grupo)));

  async function handleGuardar() {
    setGuardando(true);
    try {
      const widgets = DASHBOARD_WIDGETS.map((w) => ({
        widget_id: w.id,
        visible_default: visibles.get(w.id) ?? true,
      }));

      const res = await fetch(`/api/admin/roles/${rol.id}/widgets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ widgets }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar");

      sileo.success({ title: "Widgets actualizados" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Widgets de &quot;{rol.nombre}&quot;</h2>
        <Button onClick={handleGuardar} disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[420px]">
          <tbody>
            {gruposOrdenados.map((grupo) => (
              <Fragment key={grupo}>
                <tr className="bg-muted/40">
                  <td colSpan={2} className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    {grupo}
                  </td>
                </tr>
                {DASHBOARD_WIDGETS.filter((w) => w.grupo === grupo).map((w) => (
                  <tr key={w.id} className="border-b border-border last:border-0">
                    <td className="px-3 py-2.5 text-foreground">{w.titulo}</td>
                    <td className="text-right px-3 py-2.5">
                      <Switch checked={visibles.get(w.id) ?? true} onCheckedChange={() => toggle(w.id)} />
                    </td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
