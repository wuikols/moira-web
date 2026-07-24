"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import CotizacionCamposForm, {
  camposValidos,
  CAMPOS_VACIOS,
  type CotizacionCampos,
} from "./CotizacionCamposForm";
import type { UsuarioCrmBasico } from "@/types";
import { formatFolio } from "@/lib/utils";

const SIN_ASIGNAR = "sin_asignar";

export default function CrearCotizacionManualDialog({
  usuarios,
}: {
  usuarios: UsuarioCrmBasico[];
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [campos, setCampos] = useState<CotizacionCampos>(CAMPOS_VACIOS);
  const [notasInternas, setNotasInternas] = useState("");
  const [asignadoA, setAsignadoA] = useState(SIN_ASIGNAR);
  const [guardando, setGuardando] = useState(false);

  function actualizarCampos(u: Partial<CotizacionCampos>) {
    setCampos((prev) => ({ ...prev, ...u }));
  }

  function resetear() {
    setCampos(CAMPOS_VACIOS);
    setNotasInternas("");
    setAsignadoA(SIN_ASIGNAR);
  }

  async function handleCrear() {
    if (!camposValidos(campos)) {
      sileo.error({ title: "Completa todos los campos obligatorios con formato válido" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/admin/cotizaciones", {
        method: "POST",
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
          notas_internas: notasInternas || undefined,
          asignado_a: asignadoA === SIN_ASIGNAR ? null : asignadoA,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo crear la solicitud");

      sileo.success({ title: `Solicitud creada — folio ${formatFolio(data.folio)}` });
      resetear();
      setAbierto(false);
      router.push(`/admin/cotizaciones/${data.id}`);
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo crear la solicitud" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <Button size="sm" onClick={() => setAbierto(true)} className="gap-2">
        <Plus className="h-3.5 w-3.5" />
        Nueva solicitud manual
      </Button>

      <Dialog open={abierto} onOpenChange={(open) => { setAbierto(open); if (!open) resetear(); }}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nueva solicitud manual</DialogTitle>
            <DialogDescription>
              Para cuando el cliente contacta por teléfono u otro canal directo — sin el consentimiento web,
              porque no llenó el formulario público.
            </DialogDescription>
          </DialogHeader>

          <CotizacionCamposForm value={campos} onChange={actualizarCampos} />

          <div className="flex flex-col gap-1.5">
            <Label>Asignado a</Label>
            <Select value={asignadoA} onValueChange={(v) => setAsignadoA(v ?? SIN_ASIGNAR)}>
              <SelectTrigger className="w-full">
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
            <Label htmlFor="notas-manual">Notas internas</Label>
            <Textarea
              id="notas-manual"
              rows={3}
              placeholder="Ej: Cliente llamó por teléfono el 10/07, pidió cotización para..."
              value={notasInternas}
              onChange={(e) => setNotasInternas(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCrear} disabled={guardando}>
              {guardando ? "Creando..." : "Crear solicitud"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
