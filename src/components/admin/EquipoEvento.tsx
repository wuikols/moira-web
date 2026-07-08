"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { sileo } from "sileo";
import { UserPlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCLP } from "@/lib/utils";
import type { PersonalFreelance, ProyectoPersonal } from "@/types";

export default function EquipoEvento({
  proyectoId,
  asignaciones,
  personalDisponible,
}: {
  proyectoId: string;
  asignaciones: ProyectoPersonal[];
  personalDisponible: PersonalFreelance[];
}) {
  const router = useRouter();
  const [freelancerId, setFreelancerId] = useState("");
  const [rol, setRol] = useState("");
  const [tarifa, setTarifa] = useState("");
  const [asignando, setAsignando] = useState(false);

  async function asignar() {
    if (!freelancerId || !rol.trim()) {
      sileo.error({ title: "Elige un freelancer e indica su rol en el evento" });
      return;
    }
    setAsignando(true);
    try {
      const res = await fetch(`/api/admin/proyectos/${proyectoId}/personal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          freelancer_id: freelancerId,
          rol_en_evento: rol,
          tarifa_acordada: tarifa ? Number(tarifa) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo asignar");

      if (data.warning) {
        sileo.warning({ title: data.warning });
      } else {
        sileo.success({ title: "Freelancer asignado" });
      }
      setFreelancerId("");
      setRol("");
      setTarifa("");
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo asignar" });
    } finally {
      setAsignando(false);
    }
  }

  async function togglePago(asignacion: ProyectoPersonal) {
    const nuevoEstado = asignacion.estado_pago === "pagado" ? "pendiente" : "pagado";
    const res = await fetch(`/api/admin/proyecto-personal/${asignacion.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado_pago: nuevoEstado }),
    });
    if (!res.ok) {
      sileo.error({ title: "No se pudo actualizar el pago" });
      return;
    }
    router.refresh();
  }

  async function quitar(id: string) {
    if (!confirm("¿Quitar a este freelancer del evento?")) return;
    const res = await fetch(`/api/admin/proyecto-personal/${id}`, { method: "DELETE" });
    if (!res.ok) {
      sileo.error({ title: "No se pudo quitar" });
      return;
    }
    router.refresh();
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Equipo del evento</h2>

      {asignaciones.length === 0 ? (
        <p className="text-sm text-muted-foreground mb-4">Sin freelancers asignados todavía.</p>
      ) : (
        <div className="flex flex-col gap-2 mb-4">
          {asignaciones.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0"
            >
              <div>
                <Link href={`/admin/personal/${a.freelancer_id}`} className="font-medium text-primary hover:underline">
                  {a.freelancer?.nombre ?? "Freelancer"}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {a.rol_en_evento}
                  {a.tarifa_acordada ? ` · ${formatCLP(a.tarifa_acordada)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => togglePago(a)}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    a.estado_pago === "pagado"
                      ? "bg-success/15 text-success"
                      : "bg-secondary/20 text-secondary"
                  }`}
                >
                  {a.estado_pago === "pagado" ? "Pagado" : "Pendiente"}
                </button>
                <Button variant="ghost" size="icon" onClick={() => quitar(a.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2 bg-muted/50 rounded-lg p-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Freelancer</label>
          <Select value={freelancerId} onValueChange={(v) => setFreelancerId((v as string) ?? "")}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Elegir...">
                {(v: string) => {
                  const p = personalDisponible.find((x) => x.id === v);
                  return p ? `${p.nombre} — ${p.especialidad}` : "Elegir...";
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {personalDisponible.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nombre} — {p.especialidad}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Rol en el evento</label>
          <Input value={rol} onChange={(e) => setRol(e.target.value)} className="w-40 h-9" placeholder="Ej: Garzón principal" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Tarifa acordada</label>
          <Input
            type="number"
            min={0}
            value={tarifa}
            onChange={(e) => setTarifa(e.target.value)}
            className="w-32 h-9"
          />
        </div>
        <Button size="sm" onClick={asignar} disabled={asignando}>
          <UserPlus className="h-3.5 w-3.5" />
          Asignar
        </Button>
      </div>
    </div>
  );
}
