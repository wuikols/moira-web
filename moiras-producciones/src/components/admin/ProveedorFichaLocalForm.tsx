"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProveedorFichaLocal } from "@/types";

function numeroOVacio(v?: number | null) {
  return v === undefined || v === null ? "" : String(v);
}

export default function ProveedorFichaLocalForm({
  proveedorId,
  ficha,
}: {
  proveedorId: string;
  ficha?: ProveedorFichaLocal;
}) {
  const router = useRouter();
  const [aforoBanquete, setAforoBanquete] = useState(numeroOVacio(ficha?.capacidad_aforo_banquete));
  const [aforoTeatro, setAforoTeatro] = useState(numeroOVacio(ficha?.capacidad_aforo_teatro));
  const [alturaTecho, setAlturaTecho] = useState(numeroOVacio(ficha?.altura_libre_techo));
  const [potenciaKva, setPotenciaKva] = useState(numeroOVacio(ficha?.potencia_electrica_kva));
  const [decibeles, setDecibeles] = useState(numeroOVacio(ficha?.restricciones_decibeles));
  const [planBClima, setPlanBClima] = useState(ficha?.plan_b_clima ?? "");
  const [guardando, setGuardando] = useState(false);

  async function handleGuardar() {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/proveedores/${proveedorId}/ficha-local`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          capacidad_aforo_banquete: aforoBanquete ? Number(aforoBanquete) : undefined,
          capacidad_aforo_teatro: aforoTeatro ? Number(aforoTeatro) : undefined,
          altura_libre_techo: alturaTecho ? Number(alturaTecho) : undefined,
          potencia_electrica_kva: potenciaKva ? Number(potenciaKva) : undefined,
          restricciones_decibeles: decibeles ? Number(decibeles) : undefined,
          plan_b_clima: planBClima || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al guardar");

      sileo.success({ title: "Ficha técnica del local guardada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <div>
        <h2 className="font-semibold text-foreground">Ficha técnica del local</h2>
        <p className="text-sm text-muted-foreground">
          Solo para proveedores de tipo &quot;Locales y Recintos&quot; — se usa al diseñar el
          montaje del evento (aforo, potencia disponible, restricciones).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="aforo-banquete">Aforo banquete (mesas redondas)</Label>
          <Input
            id="aforo-banquete"
            type="number"
            min={0}
            value={aforoBanquete}
            onChange={(e) => setAforoBanquete(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="aforo-teatro">Aforo teatro (sillas)</Label>
          <Input
            id="aforo-teatro"
            type="number"
            min={0}
            value={aforoTeatro}
            onChange={(e) => setAforoTeatro(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="altura-techo">Altura libre de techo (m)</Label>
          <Input
            id="altura-techo"
            type="number"
            min={0}
            step="0.1"
            value={alturaTecho}
            onChange={(e) => setAlturaTecho(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="potencia-kva">Potencia eléctrica disponible (KVA)</Label>
          <Input
            id="potencia-kva"
            type="number"
            min={0}
            step="0.1"
            value={potenciaKva}
            onChange={(e) => setPotenciaKva(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="decibeles">Límite de decibeles permitido</Label>
        <Input
          id="decibeles"
          type="number"
          min={0}
          value={decibeles}
          onChange={(e) => setDecibeles(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="plan-b-clima">Plan B ante lluvia / mal clima</Label>
        <Textarea
          id="plan-b-clima"
          rows={3}
          placeholder="Ej: carpa de respaldo disponible con 48h de aviso, capacidad interior reducida a..."
          value={planBClima}
          onChange={(e) => setPlanBClima(e.target.value)}
        />
      </div>

      <Button onClick={handleGuardar} disabled={guardando} className="w-fit">
        {guardando ? "Guardando..." : "Guardar ficha técnica"}
      </Button>
    </div>
  );
}
