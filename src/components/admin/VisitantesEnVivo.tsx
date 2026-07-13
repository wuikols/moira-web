"use client";

import { useEffect, useState } from "react";
import { Circle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/**
 * Cuenta en vivo cuántas personas están navegando el sitio público ahora
 * mismo, uniéndose al mismo canal de presencia que el sitio público usa
 * (ver VisitorTracker). No consulta la base de datos — el conteo vive
 * solo en el estado de presencia de Supabase Realtime.
 */
export default function VisitantesEnVivo() {
  const [cantidad, setCantidad] = useState<number>(0);

  useEffect(() => {
    const supabase = createClient();

    // React Strict Mode (dev) / Fast Refresh:
    const existente = supabase.getChannels().find((ch) => ch.topic === "realtime:visitantes-en-vivo");
    if (existente) supabase.removeChannel(existente);

    // Fallback seguro por si crypto.randomUUID no está disponible en HTTP
    const generarId = () => {
      try {
        return crypto.randomUUID();
      } catch {
        return Math.random().toString(36).substring(2, 15);
      }
    };

    const adminKey = `admin_${generarId()}`;
    const channel = supabase.channel("visitantes-en-vivo", {
      config: { presence: { key: adminKey } },
    });

    const updateCount = () => {
      const state = channel.presenceState();
      console.log("[VisitantesEnVivo] Estado de presencia recibido:", state);
      const keys = Object.keys(state).filter((k) => !k.startsWith("admin_"));
      setCantidad(keys.length);
    };

    channel
      .on("presence", { event: "sync" }, updateCount)
      .on("presence", { event: "join" }, updateCount)
      .on("presence", { event: "leave" }, updateCount)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          channel.track({ is_admin: true });
        }
      });

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-success/10 shrink-0">
        <Circle className="h-3 w-3 fill-success text-success animate-pulse" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{cantidad}</p>
        <p className="text-sm text-muted-foreground mt-1">En línea ahora</p>
      </div>
    </div>
  );
}
