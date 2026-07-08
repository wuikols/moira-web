"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RECURSOS_CRM, ACCIONES_CRM } from "@/config/recursos-crm";
import type { Rol, RolPermiso, RecursoCrm, AccionCrm } from "@/types";

function clavePermiso(recurso: RecursoCrm, accion: AccionCrm) {
  return `${recurso}:${accion}`;
}

export default function PermisosMatrix({
  rol,
  permisosDelRol,
}: {
  rol: Rol;
  permisosDelRol: RolPermiso[];
}) {
  const router = useRouter();
  const [marcados, setMarcados] = useState<Set<string>>(
    () => new Set(permisosDelRol.map((p) => clavePermiso(p.recurso, p.accion)))
  );
  const [guardando, setGuardando] = useState(false);

  function toggle(recurso: RecursoCrm, accion: AccionCrm) {
    const clave = clavePermiso(recurso, accion);
    setMarcados((prev) => {
      const next = new Set(prev);
      if (next.has(clave)) next.delete(clave);
      else next.add(clave);
      return next;
    });
  }

  const gruposOrdenados = Array.from(new Set(RECURSOS_CRM.map((r) => r.grupo)));

  async function handleGuardar() {
    setGuardando(true);
    try {
      const permisos = Array.from(marcados).map((clave) => {
        const [recurso, accion] = clave.split(":") as [RecursoCrm, AccionCrm];
        return { recurso, accion };
      });

      const res = await fetch(`/api/admin/roles/${rol.id}/permisos`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permisos }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar");

      sileo.success({ title: "Permisos actualizados" });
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
        <h2 className="font-semibold text-foreground">Permisos de &quot;{rol.nombre}&quot;</h2>
        <Button onClick={handleGuardar} disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Módulo
              </th>
              {ACCIONES_CRM.map((a) => (
                <th
                  key={a.accion}
                  className="text-center px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  {a.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {gruposOrdenados.map((grupo) => (
              <Fragment key={grupo}>
                <tr className="bg-muted/40">
                  <td colSpan={ACCIONES_CRM.length + 1} className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                    {grupo}
                  </td>
                </tr>
                {RECURSOS_CRM.filter((r) => r.grupo === grupo).map((r) => (
                  <tr key={r.recurso} className="border-b border-border last:border-0">
                    <td className="px-3 py-2.5 text-foreground">{r.label}</td>
                    {ACCIONES_CRM.map((a) => (
                      <td key={a.accion} className="text-center px-3 py-2.5">
                        <Checkbox
                          checked={marcados.has(clavePermiso(r.recurso, a.accion))}
                          onCheckedChange={() => toggle(r.recurso, a.accion)}
                        />
                      </td>
                    ))}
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
