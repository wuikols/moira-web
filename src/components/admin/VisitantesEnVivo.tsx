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

    // React Strict Mode (dev) / Fast Refresh puede volver a montar este
    // componente antes de que el cleanup del canal anterior termine de
    // desuscribirlo — sin esto, el segundo .subscribe() sobre el mismo
    // topic revienta con "cannot add presence callbacks after subscribe()".
    const existente = supabase.getChannels().find((ch) => ch.topic === "realtime:visitantes-en-vivo");
    if (existente) supabase.removeChannel(existente);

    const channel = supabase.channel("visitantes-en-vivo", {
      config: { presence: { key: "admin_dashboard" } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const keys = Object.keys(channel.presenceState()).filter((k) => k !== "admin_dashboard");
        setCantidad(keys.length);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          channel.track({ is_admin: true });
          const keys = Object.keys(channel.presenceState()).filter((k) => k !== "admin_dashboard");
          setCantidad(keys.length);
        }
      });

    return () => {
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
