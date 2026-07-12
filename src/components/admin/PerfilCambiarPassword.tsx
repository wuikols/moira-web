"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function PerfilCambiarPassword() {
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function cambiar() {
    if (nueva.length < 8) {
      sileo.error({ title: "La contraseña debe tener al menos 8 caracteres" });
      return;
    }
    if (nueva !== confirmar) {
      sileo.error({ title: "Las contraseñas no coinciden" });
      return;
    }
    setGuardando(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: nueva });
      if (error) throw error;
      sileo.success({ title: "Contraseña actualizada" });
      setNueva("");
      setConfirmar("");
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo cambiar la contraseña" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-4">Cambiar contraseña</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="perfil-password-nueva">Nueva contraseña</Label>
          <Input
            id="perfil-password-nueva"
            type="password"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            placeholder="Mínimo 8 caracteres"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="perfil-password-confirmar">Confirmar contraseña</Label>
          <Input
            id="perfil-password-confirmar"
            type="password"
            value={confirmar}
            onChange={(e) => setConfirmar(e.target.value)}
          />
        </div>
      </div>
      <div className="flex justify-end mt-4">
        <Button onClick={cambiar} disabled={guardando || !nueva || !confirmar}>
          {guardando ? "Cambiando..." : "Cambiar contraseña"}
        </Button>
      </div>
    </div>
  );
}
