"use client";

import { useState } from "react";
import { formatDate } from "@/lib/utils";
import { ESTADO_LABEL, TIPO_EVENTO_LABEL, labelCampoSolicitud } from "@/config/campos-solicitud";
import { metaActividad } from "@/config/actividad-tipos";
import type { CotizacionEstado, EventoTipo } from "@/types";

export interface Actividad {
  id: string;
  tipo: string;
  actor_tipo?: string;
  actor_id?: string;
  datos: Record<string, unknown>;
  created_at: string;
}

/** "· por Fulano" / "· por el cliente" / "· por el sistema" según quién generó la actividad. */
export function labelActor(a: Actividad, actorNombres: Record<string, string>): string | null {
  if (a.actor_tipo === "cliente") return "el cliente";
  if (a.actor_tipo === "sistema") return "el sistema";
  if (a.actor_tipo === "usuario") return a.actor_id ? (actorNombres[a.actor_id] ?? "Usuario eliminado") : null;
  return null;
}

export interface CambioCampo {
  campo: string;
  anterior: unknown;
  nuevo: unknown;
  anterior_label?: string;
  nuevo_label?: string;
}

const VACIO = "(vacío)";
const LARGO_MAX = 120;

function formatValor(campo: string, valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return VACIO;
  if (campo === "estado") return ESTADO_LABEL[valor as CotizacionEstado] ?? String(valor);
  if (campo === "tipo_evento") return TIPO_EVENTO_LABEL[valor as EventoTipo] ?? String(valor);
  if (Array.isArray(valor)) return valor.length ? valor.join(", ") : VACIO;
  return String(valor);
}

/** Texto "Campo: antes → después" de un cambio — reutilizado en el resumen
 *  corto de la tarjeta Gestión y en el detalle completo de Actividad. */
export function textoCambio(cambio: CambioCampo): string {
  const anterior = cambio.anterior_label ?? formatValor(cambio.campo, cambio.anterior);
  const nuevo = cambio.nuevo_label ?? formatValor(cambio.campo, cambio.nuevo);
  return `${labelCampoSolicitud(cambio.campo)}: ${anterior} → ${nuevo}`;
}

function TextoTruncable({ texto }: { texto: string }) {
  const [expandido, setExpandido] = useState(false);
  if (texto.length <= LARGO_MAX) return <>{texto}</>;
  return (
    <>
      {expandido ? texto : `${texto.slice(0, LARGO_MAX)}…`}{" "}
      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        className="text-primary hover:underline"
      >
        {expandido ? "ver menos" : "ver más"}
      </button>
    </>
  );
}

function DetalleCambio({ cambio }: { cambio: CambioCampo }) {
  return (
    <li className="text-xs text-muted-foreground">
      <TextoTruncable texto={textoCambio(cambio)} />
    </li>
  );
}

/**
 * Línea de tiempo de la tabla `actividades` — el registro inmutable que las
 * fases 2-4 ya venían escribiendo y que recién ahora se muestra en la UI.
 */
export default function ActividadTimeline({
  actividades,
  actorNombres = {},
}: {
  actividades: Actividad[];
  actorNombres?: Record<string, string>;
}) {
  if (actividades.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        Sin actividad registrada todavía.
      </p>
    );
  }

  return (
    <ol className="relative flex flex-col gap-0">
      {actividades.map((a, i) => {
        const meta = metaActividad(a.tipo);
        const Icono = meta.icon;
        return (
          <li key={a.id} className="relative flex gap-3 pb-6 last:pb-0">
            {i < actividades.length - 1 && (
              <span className="absolute left-[15px] top-8 bottom-0 w-px bg-border" aria-hidden />
            )}
            <span className={`h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 ${meta.color}`}>
              <Icono className="h-4 w-4" />
            </span>
            <div className="pt-1 min-w-0">
              <p className="text-sm font-medium text-foreground">{meta.label}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(a.created_at)}
                {labelActor(a, actorNombres) && ` · por ${labelActor(a, actorNombres)}`}
              </p>
              {a.tipo === "lead_editado" && Array.isArray(a.datos?.cambios) && (
                <ul className="mt-1.5 flex flex-col gap-0.5 list-disc list-inside">
                  {(a.datos.cambios as CambioCampo[]).map((c, idx) => (
                    <DetalleCambio key={idx} cambio={c} />
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
