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
  const [debugState, setDebugState] = useState<string>("init");
  const [debugStatus, setDebugStatus] = useState<string>("connecting");

  useEffect(() => {
    const supabase = createClient();

    // Fallback seguro por si crypto.randomUUID no está disponible en HTTP
    const generarId = () => {
      try {
        return crypto.randomUUID();
      } catch {
        return Math.random().toString(36).substring(2, 15);
      }
    };

    // EVITAR CONFLICTOS DE REACT 18
    const existingChannel = supabase.getChannels().find(ch => ch.topic === "realtime:visitantes-en-vivo");
    if (existingChannel) {
      supabase.removeChannel(existingChannel);
    }

    const adminKey = `admin_${generarId()}`;
    const channel = supabase.channel("visitantes-en-vivo", {
      config: { presence: { key: adminKey } },
    });

    const updateCount = () => {
      const state = channel.presenceState();
      setDebugState(JSON.stringify(state));
      const keys = Object.keys(state).filter((k) => !k.startsWith("admin_"));
      setCantidad(keys.length);
    };

    channel
      .on("presence", { event: "sync" }, updateCount)
      .on("presence", { event: "join" }, updateCount)
      .on("presence", { event: "leave" }, updateCount)
      .subscribe((status, err) => {
        setDebugStatus(`${status} ${err?.message || ""}`);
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
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-3 bg-card px-4 py-2 rounded-full border border-border shadow-sm">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-success"></span>
        </span>
        <div className="text-right">
          <p className="text-sm font-medium text-foreground leading-none">
            {cantidad} <span className="font-normal text-muted-foreground">En línea ahora</span>
          </p>
        </div>
      </div>
      <div className="text-[10px] text-muted-foreground mt-1 max-w-[200px] break-all text-right">
        Status: {debugStatus} <br/>
        State: {debugState}
      </div>
    </div>
  );
}
