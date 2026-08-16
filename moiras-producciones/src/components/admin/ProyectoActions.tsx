"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Proyecto, ProyectoEstado, UsuarioCrmBasico } from "@/types";

const ESTADOS: { valor: ProyectoEstado; label: string }[] = [
  { valor: "planificacion", label: "Planificación" },
  { valor: "en_curso", label: "En curso" },
  { valor: "finalizado", label: "Finalizado" },
  { valor: "cancelado", label: "Cancelado" },
];

const SIN_ASIGNAR = "sin_asignar";

export default function ProyectoActions({
  proyecto,
  usuarios,
}: {
  proyecto: Proyecto;
  usuarios: UsuarioCrmBasico[];
}) {
  const router = useRouter();
  const [estado, setEstado] = useState<ProyectoEstado>(proyecto.estado);
  const [productorId, setProductorId] = useState(proyecto.productor_id ?? SIN_ASIGNAR);
  const [coordinadorId, setCoordinadorId] = useState(proyecto.coordinador_id ?? SIN_ASIGNAR);
  const [guardando, setGuardando] = useState(false);

  async function handleGuardar() {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/proyectos/${proyecto.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estado,
          productor_id: productorId === SIN_ASIGNAR ? null : productorId,
          coordinador_id: coordinadorId === SIN_ASIGNAR ? null : coordinadorId,
        }),
      });
      if (!res.ok) throw new Error("Error al guardar");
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
        <Select value={estado} onValueChange={(v) => setEstado(v as ProyectoEstado)}>
          <SelectTrigger>
            <SelectValue>{(v: ProyectoEstado) => ESTADOS.find((e) => e.valor === v)?.label}</SelectValue>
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
        <Label>Productor</Label>
        <Select value={productorId} onValueChange={(v) => setProductorId(v ?? SIN_ASIGNAR)}>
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
        <Label>Coordinador</Label>
        <Select value={coordinadorId} onValueChange={(v) => setCoordinadorId(v ?? SIN_ASIGNAR)}>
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

      <Button onClick={handleGuardar} disabled={guardando} className="w-full">
        {guardando ? "Guardando..." : "Guardar cambios"}
      </Button>
    </div>
  );
}
