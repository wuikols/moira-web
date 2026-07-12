"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatCelularCL, isValidTelefonoCL } from "@/lib/utils";

interface Props {
  nombreCompleto: string;
  email: string;
  celular: string;
  rol: string;
}

export default function PerfilForm({ nombreCompleto, email, celular, rol }: Props) {
  const router = useRouter();
  const [nombre, setNombre] = useState(nombreCompleto);
  const [cel, setCel] = useState(celular);
  const [celTouched, setCelTouched] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const celValido = !cel || isValidTelefonoCL(cel);

  async function guardar() {
    if (!nombre.trim()) {
      sileo.error({ title: "El nombre no puede quedar vacío" });
      return;
    }
    if (!celValido) {
      sileo.error({ title: "El celular ingresado no es válido" });
      return;
    }
    setGuardando(true);
    try {
      const res = await fetch("/api/admin/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre_completo: nombre.trim(), celular: cel || null }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "No se pudo guardar");
      }
      sileo.success({ title: "Perfil actualizado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Información personal</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="perfil-nombre">Nombre completo</Label>
          <Input id="perfil-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="perfil-email">Email</Label>
          <Input id="perfil-email" value={email} disabled />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="perfil-celular">Celular</Label>
          <Input
            id="perfil-celular"
            value={cel}
            onChange={(e) => setCel(formatCelularCL(e.target.value))}
            onBlur={() => setCelTouched(true)}
            aria-invalid={celTouched && !celValido}
            placeholder="+56 9 1234 5678"
          />
          {celTouched && !celValido && (
            <span className="text-xs text-destructive">Ingresa un celular chileno completo, ej: +56 9 1234 5678.</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Rol</Label>
          <Input value={rol} disabled />
        </div>
      </div>
      <div className="flex justify-end mt-4">
        <Button onClick={guardar} disabled={guardando} className={cn(guardando && "opacity-70")}>
          {guardando ? "Guardando..." : "Guardar cambios"}
        </Button>
      </div>
    </div>
  );
}
