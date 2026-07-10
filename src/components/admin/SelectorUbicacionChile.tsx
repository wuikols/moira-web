"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { CHILE_DIVISIONES } from "@/config/chile-divisiones";

export function derivarUbicacion(comuna: string) {
  for (const r of CHILE_DIVISIONES) {
    for (const p of r.provincias) {
      if (p.comunas.includes(comuna)) {
        return { region: r.region, provincia: p.nombre };
      }
    }
  }
  return { region: "", provincia: "" };
}

const selectClase =
  "flex h-10 w-full items-center rounded-lg border border-border bg-input/50 px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Selector en cascada Región → Provincia → Comuna. Solo la comuna se
 * guarda (región/provincia se derivan de ella al montar el componente),
 * ya que cada comuna de Chile pertenece a exactamente una provincia y región.
 *
 * Usa <select> nativo del navegador a propósito: el componente Select de la
 * librería de UI (base-ui) cierra el Dialog padre al elegir una opción
 * cuando queda anidado dentro de él (bug real, reproducido de forma
 * consistente incluso con modal={false}) — el <select> nativo no tiene ese
 * problema porque el navegador lo renderiza fuera del árbol de React/portales.
 *
 * Para reiniciar la ubicación al cambiar de registro (ej. otro cliente en el
 * mismo Dialog), el padre debe pasar una `key` distinta por registro.
 */
export default function SelectorUbicacionChile({
  comuna,
  onChange,
}: {
  comuna: string;
  onChange: (comuna: string) => void;
}) {
  const [{ region, provincia }, setUbicacion] = useState(() => derivarUbicacion(comuna));

  const regionData = CHILE_DIVISIONES.find((r) => r.region === region);
  const provinciaData = regionData?.provincias.find((p) => p.nombre === provincia);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ubicacion-region">Región</Label>
        <select
          id="ubicacion-region"
          className={selectClase}
          value={region}
          onChange={(e) => {
            setUbicacion({ region: e.target.value, provincia: "" });
            onChange("");
          }}
        >
          <option value="">Selecciona</option>
          {CHILE_DIVISIONES.map((r) => (
            <option key={r.region} value={r.region}>
              {r.region}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ubicacion-provincia">Provincia</Label>
        <select
          id="ubicacion-provincia"
          className={selectClase}
          value={provincia}
          onChange={(e) => {
            setUbicacion((u) => ({ ...u, provincia: e.target.value }));
            onChange("");
          }}
          disabled={!region}
        >
          <option value="">Selecciona</option>
          {regionData?.provincias.map((p) => (
            <option key={p.nombre} value={p.nombre}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="ubicacion-comuna">Comuna</Label>
        <select
          id="ubicacion-comuna"
          className={selectClase}
          value={comuna}
          onChange={(e) => onChange(e.target.value)}
          disabled={!provincia}
        >
          <option value="">Selecciona</option>
          {provinciaData?.comunas.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
