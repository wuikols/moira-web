"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isValidRutCL } from "@/lib/utils";

export default function ContratoRutForm({
  token,
  rutInicial,
}: {
  token: string;
  rutInicial?: string;
}) {
  const router = useRouter();
  const [rut, setRut] = useState(rutInicial ?? "");
  const [enviando, setEnviando] = useState(false);

  const rutValido = rut.trim().length > 0 && isValidRutCL(rut);

  async function handleContinuar() {
    if (!isValidRutCL(rut)) {
      sileo.error({ title: "Ingresa un RUT válido" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch(`/api/contrato/${token}/rut`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rut }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo continuar" });
        setEnviando(false);
        return;
      }

      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo continuar, intenta nuevamente" });
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Antes de continuar</CardTitle>
        <p className="text-sm text-muted-foreground">
          Necesitamos tu RUT para incluirlo en el contrato.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rut">Tu RUT</Label>
          <Input
            id="rut"
            placeholder="12.345.678-9"
            value={rut}
            onChange={(e) => setRut(e.target.value)}
          />
        </div>
        <Button onClick={handleContinuar} disabled={enviando || !rutValido}>
          {enviando ? "Guardando..." : "Continuar"}
        </Button>
      </CardContent>
    </Card>
  );
}
