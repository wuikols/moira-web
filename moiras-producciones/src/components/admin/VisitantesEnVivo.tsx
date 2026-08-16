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
  const [isConnecting, setIsConnecting] = useState<boolean>(true);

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

    const adminKey = `admin_${generarId()}`;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let isMounted = true;

    // Removemos cualquier canal previo para forzar una nueva conexión (por si acaso).
    // NOTA: No hacemos esto inmediatamente para evitar el bug de leave/join en Supabase.
    // Lo manejaremos limpiamente retrasando el join.
    const existingChannel = supabase.getChannels().find(ch => ch.topic === "realtime:visitantes-en-vivo");
    if (existingChannel) {
      supabase.removeChannel(existingChannel);
    }

    // Retrasamos la creación 200ms para asegurar que si React Strict Mode montó/desmontó rápido,
    // el unsubscribe() del canal anterior llegue al servidor ANTES que nuestro nuevo subscribe().
    // Esto evita que Supabase cierre silenciosamente el socket por el race condition de Phoenix.
    const timer = setTimeout(() => {
      if (!isMounted) return;

      channel = supabase.channel("visitantes-en-vivo", {
        config: { presence: { key: adminKey } },
      });
      // Alias no-nulo: los callbacks de abajo corren después, y TS no puede
      // asumir que `channel` (let, potencialmente null) siga asignado para
      // entonces — este const sí lo garantiza.
      const ch = channel;

      const updateCount = () => {
        const state = ch.presenceState();
        const keys = Object.keys(state).filter((k) => !k.startsWith("admin_"));
        setCantidad(keys.length);
        setIsConnecting(false);
      };

      ch
        .on("presence", { event: "sync" }, updateCount)
        .on("presence", { event: "join" }, updateCount)
        .on("presence", { event: "leave" }, updateCount)
        .subscribe((status: string) => {
          if (status === "SUBSCRIBED") {
            setIsConnecting(false);
            ch.track({ is_admin: true });
          }
        });
    }, 200);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      if (channel) {
        channel.unsubscribe();
        supabase.removeChannel(channel);
      }
    };
  }, []);

  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border">
      <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-success/10 shrink-0">
        {isConnecting ? (
          <div className="w-3 h-3 rounded-full border-2 border-success border-t-transparent animate-spin" />
        ) : (
          <Circle className="h-3 w-3 fill-success text-success animate-pulse" />
        )}
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">
          {isConnecting ? "..." : cantidad}
        </p>
        <p className="text-sm text-muted-foreground mt-1">En línea ahora</p>
      </div>
    </div>
  );
}
