"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import CotizacionCamposForm, {
  camposValidos,
  type CotizacionCampos,
} from "./CotizacionCamposForm";
import type { Cotizacion } from "@/types";

/** El comuna guardado en `region` viene compuesto como "Comuna, Región" (ver Step2FechaLugar del cotizador público). */
function comunaDesdeRegion(region: string): string {
  return region.split(",")[0]?.trim() ?? "";
}

export default function EditarCotizacionDialog({ cotizacion }: { cotizacion: Cotizacion }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [campos, setCampos] = useState<CotizacionCampos>(() => ({
    tipo_evento: cotizacion.tipo_evento,
    fecha_evento: cotizacion.fecha_evento,
    hora_inicio: cotizacion.hora_inicio?.slice(0, 5) ?? "",
    hora_termino: cotizacion.hora_termino?.slice(0, 5) ?? "",
    lugar_evento: cotizacion.lugar_evento,
    comuna: comunaDesdeRegion(cotizacion.region),
    region: cotizacion.region,
    nombre_cliente: cotizacion.nombre_cliente,
    nombre_pareja: cotizacion.nombre_pareja ?? "",
    email: cotizacion.email,
    telefono: cotizacion.telefono,
    num_invitados: String(cotizacion.num_invitados),
    servicios: cotizacion.servicios ?? [],
    descripcion: cotizacion.descripcion ?? "",
    como_conocio: cotizacion.como_conocio ?? "",
    presupuesto_estimado: cotizacion.presupuesto_estimado ?? "",
  }));
  const [guardando, setGuardando] = useState(false);

  function actualizarCampos(u: Partial<CotizacionCampos>) {
    setCampos((prev) => ({ ...prev, ...u }));
  }

  async function handleGuardar() {
    if (!camposValidos(campos)) {
      sileo.error({ title: "Completa todos los campos obligatorios con formato válido" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch(`/api/cotizaciones/${cotizacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo_evento: campos.tipo_evento,
          fecha_evento: campos.fecha_evento,
          hora_inicio: campos.hora_inicio,
          hora_termino: campos.hora_termino,
          lugar_evento: campos.lugar_evento,
          region: campos.region,
          nombre_cliente: campos.nombre_cliente,
          nombre_pareja: campos.nombre_pareja || undefined,
          email: campos.email,
          telefono: campos.telefono,
          num_invitados: Number(campos.num_invitados),
          servicios: campos.servicios,
          descripcion: campos.descripcion || undefined,
          como_conocio: campos.como_conocio || undefined,
          presupuesto_estimado: campos.presupuesto_estimado || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar");

      sileo.success({ title: "Solicitud actualizada" });
      setAbierto(false);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAbierto(true)} className="gap-2">
        <Pencil className="h-3.5 w-3.5" />
        Editar
      </Button>

      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar solicitud</DialogTitle>
            <DialogDescription>
              Todos los campos del evento son editables. El consentimiento legal registrado no se ve afectado.
            </DialogDescription>
          </DialogHeader>

          <CotizacionCamposForm value={campos} onChange={actualizarCampos} />

          <DialogFooter>
            <Button variant="outline" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardar} disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
