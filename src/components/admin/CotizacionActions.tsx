"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EditarCotizacionDialog from "./EditarCotizacionDialog";
import EliminarForzadoDialog from "./EliminarForzadoDialog";
import { ESTADOS } from "@/config/campos-solicitud";
import { textoCambio, labelActor, type Actividad, type CambioCampo } from "./ActividadTimeline";
import { formatDate } from "@/lib/utils";
import type { Cotizacion, CotizacionEstado, UsuarioCrmBasico } from "@/types";

const SIN_ASIGNAR = "sin_asignar";

export default function CotizacionActions({
  cotizacion,
  usuarios,
  puedeEliminar,
  puedeEliminarDeVerdad,
  puedeEditar,
  esAdmin,
  cambiosRecientes = [],
  actorNombres = {},
}: {
  cotizacion: Cotizacion;
  usuarios: UsuarioCrmBasico[];
  puedeEliminar?: boolean;
  puedeEliminarDeVerdad?: boolean;
  puedeEditar?: boolean;
  esAdmin?: boolean;
  cambiosRecientes?: Actividad[];
  actorNombres?: Record<string, string>;
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<CotizacionEstado>(cotizacion.estado);
  const [notas, setNotas] = useState(cotizacion.notas_internas ?? "");
  const [asignadoA, setAsignadoA] = useState(cotizacion.asignado_a ?? SIN_ASIGNAR);
  const [guardando, setGuardando] = useState(false);
  const [saved, setSaved] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [eliminandoForzado, setEliminandoForzado] = useState(false);

  // La cotización puede cambiar de estado sola (ej. a "ganada" al firmarse
  // un contrato) — sin esto, el panel se quedaría mostrando el estado
  // viejo hasta recargar la página a mano.
  useEffect(() => {
    setEstado(cotizacion.estado);
    setNotas(cotizacion.notas_internas ?? "");
    setAsignadoA(cotizacion.asignado_a ?? SIN_ASIGNAR);
  }, [cotizacion]);

  async function handleSave() {
    setGuardando(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/cotizaciones/${cotizacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          notas_internas: notas || undefined,
          asignado_a: asignadoA === SIN_ASIGNAR ? null : asignadoA,
        }),
      });
      if (!res.ok) throw new Error("Error al guardar");
      setSaved(true);
      router.refresh();
      sileo.success({ title: "Cambios guardados" });
    } catch {
      sileo.error({ title: "No se pudieron guardar los cambios" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleEliminar() {
    const esWeb = cotizacion.origen === "web_cotizador";
    const mensaje = esWeb
      ? `¿Eliminar la solicitud de ${cotizacion.nombre_cliente}? Llegó por el formulario web y tiene consentimiento legal registrado (Ley 21.719) — al eliminarla, esa evidencia se borra también. Esta acción no se puede deshacer.`
      : `¿Eliminar la solicitud de ${cotizacion.nombre_cliente}? Esta acción no se puede deshacer.`;
    if (!confirm(mensaje)) {
      return;
    }
    setEliminando(true);
    try {
      const res = await fetch(`/api/cotizaciones/${cotizacion.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo: "spam" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo eliminar" });
        return;
      }
      sileo.success({ title: "Solicitud eliminada" });
      router.push("/admin/cotizaciones");
    } catch {
      sileo.error({ title: "No se pudo eliminar, intenta nuevamente" });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-foreground">Gestión</h2>
        {puedeEditar && <EditarCotizacionDialog cotizacion={cotizacion} />}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Estado</Label>
        <Select value={estado} onValueChange={(v) => setEstado(v as CotizacionEstado)}>
          <SelectTrigger>
            <SelectValue>{(v: CotizacionEstado) => ESTADOS.find((e) => e.valor === v)?.label}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {ESTADOS.map((e) => (
              <SelectItem key={e.valor} value={e.valor}>
                {e.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Asignado a</Label>
        <Select value={asignadoA} onValueChange={(v) => setAsignadoA(v ?? SIN_ASIGNAR)}>
          <SelectTrigger>
            <SelectValue placeholder="Sin asignar">
              {(v: string) =>
                v === SIN_ASIGNAR
                  ? "Sin asignar"
                  : (usuarios.find((u) => u.id === v)?.nombre_completo ?? "Sin asignar")
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={SIN_ASIGNAR}>Sin asignar</SelectItem>
            {usuarios.map((u) => (
              <SelectItem key={u.id} value={u.id}>
                {u.nombre_completo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notas">Notas internas</Label>
        <Textarea
          id="notas"
          rows={4}
          placeholder="Solo visible para el equipo..."
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </div>

      <Button onClick={handleSave} disabled={guardando} className="w-full">
        {guardando ? "Guardando..." : saved ? "✓ Guardado" : "Guardar cambios"}
      </Button>

      {cambiosRecientes.length > 0 && (
        <div className="pt-3 border-t border-border flex flex-col gap-2.5">
          <Label>Últimos cambios</Label>
          {cambiosRecientes.map((a) => {
            const actor = labelActor(a, actorNombres);
            const cambios = (a.datos?.cambios as CambioCampo[] | undefined) ?? [];
            return (
              <div key={a.id} className="text-xs">
                <p className="text-muted-foreground">
                  {formatDate(a.created_at)}
                  {actor && ` · por ${actor}`}
                </p>
                <ul className="list-disc list-inside text-foreground/80">
                  {cambios.map((c, idx) => (
                    <li key={idx}>{textoCambio(c)}</li>
                  ))}
                </ul>
              </div>
            );
          })}
          <p className="text-xs text-muted-foreground">
            Historial completo en la pestaña Actividad.
          </p>
        </div>
      )}

      {puedeEliminar && (
        <div className="pt-2 border-t border-border">
          {puedeEliminarDeVerdad ? (
            <>
              <Button
                variant="ghost"
                onClick={handleEliminar}
                disabled={eliminando}
                className="w-full text-destructive hover:text-destructive gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {eliminando ? "Eliminando..." : "Eliminar solicitud"}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-1">
                Solo si no es real o es spam. No se puede deshacer.
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground text-center">
              Esta solicitud ya avanzó — no se puede eliminar. Usa el selector de Estado para marcarla como &quot;Perdida&quot;.
            </p>
          )}
        </div>
      )}

      {esAdmin && !puedeEliminarDeVerdad && (
        <div className="pt-2 border-t border-border">
          <Button
            variant="ghost"
            onClick={() => setEliminandoForzado(true)}
            className="w-full text-destructive hover:text-destructive gap-2"
          >
            <Trash2 className="h-4 w-4" />
            Eliminar solicitud (forzado)
          </Button>
          <p className="text-xs text-muted-foreground text-center mt-1">
            Solo Administrador. Borra también cotización, contrato y todo lo asociado, aunque
            esté firmado.
          </p>
        </div>
      )}

      <EliminarForzadoDialog
        open={eliminandoForzado}
        onOpenChange={setEliminandoForzado}
        tipo="cotizacion"
        nombreEntidad={`la solicitud de ${cotizacion.nombre_cliente}`}
        impactoUrl={`/api/cotizaciones/${cotizacion.id}/impacto-borrado`}
        deleteUrl={`/api/cotizaciones/${cotizacion.id}`}
        buildBody={(motivo) => ({ forzar: true, motivo_forzado: motivo })}
        redirectTo="/admin/cotizaciones"
      />
    </div>
  );
}
