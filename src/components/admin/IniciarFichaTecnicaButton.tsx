"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";

export default function IniciarFichaTecnicaButton({ cotizacionId }: { cotizacionId: string }) {
  const router = useRouter();
  const [creando, setCreando] = useState(false);

  async function handleClick() {
    setCreando(true);
    try {
      const res = await fetch("/api/admin/fichas-tecnicas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cotizacion_id: cotizacionId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo iniciar la Ficha Técnica del Evento");
      sileo.success({ title: "Ficha Técnica del Evento iniciada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo iniciar la Ficha Técnica del Evento" });
    } finally {
      setCreando(false);
    }
  }

  return (
    <Button onClick={handleClick} disabled={creando}>
      {creando ? "Iniciando..." : "Iniciar Ficha Técnica del Evento"}
    </Button>
  );
}
