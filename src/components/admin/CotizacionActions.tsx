"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Cotizacion, CotizacionEstado, UsuarioCrmBasico } from "@/types";

const ESTADOS: { valor: CotizacionEstado; label: string }[] = [
  { valor: "nueva", label: "Nueva" },
  { valor: "en_revision", label: "En revisión" },
  { valor: "cotizacion_enviada", label: "Cotización enviada" },
  { valor: "ganada", label: "Ganada" },
  { valor: "perdida", label: "Perdida" },
];

const SIN_ASIGNAR = "sin_asignar";

export default function CotizacionActions({
  cotizacion,
  usuarios,
}: {
  cotizacion: Cotizacion;
  usuarios: UsuarioCrmBasico[];
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<CotizacionEstado>(cotizacion.estado);
  const [notas, setNotas] = useState(cotizacion.notas_internas ?? "");
  const [monto, setMonto] = useState(cotizacion.monto_cotizado?.toString() ?? "");
  const [asignadoA, setAsignadoA] = useState(cotizacion.asignado_a ?? SIN_ASIGNAR);
  const [guardando, setGuardando] = useState(false);
  const [saved, setSaved] = useState(false);

  // La cotización puede cambiar de estado sola (ej. a "ganada" al firmarse
  // un contrato) — sin esto, el panel se quedaría mostrando el estado
  // viejo hasta recargar la página a mano.
  useEffect(() => {
    setEstado(cotizacion.estado);
    setNotas(cotizacion.notas_internas ?? "");
    setMonto(cotizacion.monto_cotizado?.toString() ?? "");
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
          monto_cotizado: monto ? Number(monto) : undefined,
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

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Gestión</h2>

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
        <Label htmlFor="monto">Monto cotizado (CLP)</Label>
        <Input
          id="monto"
          type="number"
          placeholder="Ej: 1500000"
          value={monto}
          onChange={(e) => setMonto(e.target.value)}
        />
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
    </div>
  );
}
