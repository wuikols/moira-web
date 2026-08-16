"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Trash2 } from "lucide-react";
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
import type { WhatsappPlantilla, WhatsappPlantillaEstado } from "@/types";

const ESTADO_LABELS: Record<WhatsappPlantillaEstado, string> = {
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};

export default function WhatsappPlantillasManager({
  plantillasIniciales,
}: {
  plantillasIniciales: WhatsappPlantilla[];
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [idioma, setIdioma] = useState("es_CL");
  const [categoria, setCategoria] = useState("");
  const [cuerpo, setCuerpo] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function handleCrear() {
    if (!nombre.trim() || !cuerpo.trim()) {
      sileo.error({ title: "Nombre y cuerpo son obligatorios" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/admin/whatsapp/plantillas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, idioma, categoria: categoria || undefined, cuerpo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo crear la plantilla");

      sileo.success({ title: "Plantilla creada" });
      setNombre("");
      setCategoria("");
      setCuerpo("");
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo crear" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleCambiarEstado(id: string, estado: WhatsappPlantillaEstado) {
    try {
      await fetch(`/api/admin/whatsapp/plantillas/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ estado_aprobacion: estado }),
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo actualizar el estado" });
    }
  }

  async function handleEliminar(id: string) {
    try {
      await fetch(`/api/admin/whatsapp/plantillas/${id}`, { method: "DELETE" });
      sileo.success({ title: "Plantilla eliminada" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo eliminar" });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-3">
        <h2 className="font-semibold text-foreground">Nueva plantilla</h2>
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombre-plantilla">Nombre (igual al de Meta)</Label>
            <Input id="nombre-plantilla" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="idioma-plantilla">Idioma (igual al de Meta)</Label>
            <Input
              id="idioma-plantilla"
              placeholder="es_CL, es, en_US..."
              value={idioma}
              onChange={(e) => setIdioma(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="categoria-plantilla">Categoría</Label>
            <Input
              id="categoria-plantilla"
              placeholder="marketing, utility, authentication"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cuerpo-plantilla">Cuerpo del mensaje</Label>
          <Textarea
            id="cuerpo-plantilla"
            rows={3}
            value={cuerpo}
            onChange={(e) => setCuerpo(e.target.value)}
          />
        </div>
        <Button onClick={handleCrear} disabled={guardando} className="w-fit">
          {guardando ? "Guardando..." : "Agregar plantilla"}
        </Button>
      </div>

      {plantillasIniciales.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-3">
          <h2 className="font-semibold text-foreground">Plantillas cargadas</h2>
          {plantillasIniciales.map((p) => (
            <div key={p.id} className="border border-border rounded-lg p-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground">{p.nombre}</p>
                <p className="text-xs text-muted-foreground truncate">{p.cuerpo}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Select
                  value={p.estado_aprobacion}
                  onValueChange={(v) => v && handleCambiarEstado(p.id, v as WhatsappPlantillaEstado)}
                >
                  <SelectTrigger size="sm">
                    <SelectValue>{() => ESTADO_LABELS[p.estado_aprobacion]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ESTADO_LABELS).map(([valor, label]) => (
                      <SelectItem key={valor} value={valor}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="icon" onClick={() => handleEliminar(p.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
