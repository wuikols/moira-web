"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";

/** Pausa/reactiva el bot de IA para TODAS las conversaciones a la vez, sin
 *  tocar el modo individual de cada una (ver /api/admin/whatsapp/bot-global). */
export default function WhatsappBotGlobalToggle({ pausadoInicial }: { pausadoInicial: boolean }) {
  const router = useRouter();
  const [pausado, setPausado] = useState(pausadoInicial);
  const [guardando, setGuardando] = useState(false);

  async function toggle() {
    const nuevo = !pausado;
    setGuardando(true);
    try {
      const res = await fetch("/api/admin/whatsapp/bot-global", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pausado: nuevo }),
      });
      if (!res.ok) throw new Error();
      setPausado(nuevo);
      sileo.success({ title: nuevo ? "Bot pausado para todas las conversaciones" : "Bot reactivado" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo cambiar el estado global del bot" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Button type="button" size="sm" variant={pausado ? "outline" : "default"} disabled={guardando} onClick={toggle}>
      {pausado ? "🤖 Bot pausado (todas)" : "🤖 Bot activo (todas)"}
    </Button>
  );
}
