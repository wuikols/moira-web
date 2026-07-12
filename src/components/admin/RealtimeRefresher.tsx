"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Sin salida visual — se cae en cualquier página del panel para que se
 * refresque sola cuando otro usuario cambia algo en las tablas indicadas
 * (INSERT/UPDATE/DELETE), sin que haga falta recargar a mano. Usa
 * router.refresh() (re-fetch de los Server Components de la página actual,
 * no un reload completo) con un pequeño debounce para no disparar un
 * refresh por cada evento si llegan varios seguidos.
 *
 * RLS sigue aplicando en Realtime: un usuario solo recibe eventos de filas
 * que ya podría leer normalmente, mismo modelo de permisos que el resto
 * del CRM.
 */
export default function RealtimeRefresher({ tables }: { tables: string[] }) {
  const router = useRouter();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const topic = `realtime-${tables.join("-")}`;

    // Strict Mode (dev) / Fast Refresh puede re-montar antes de que el
    // cleanup anterior termine de desuscribir el mismo topic — sin esto,
    // el segundo .subscribe() revienta con "cannot add ... after subscribe()".
    const existente = supabase.getChannels().find((ch) => ch.topic === `realtime:${topic}`);
    if (existente) supabase.removeChannel(existente);

    const channel = supabase.channel(topic);

    function refrescarConDebounce() {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => router.refresh(), 400);
    }

    for (const tabla of tables) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: tabla },
        refrescarConDebounce
      );
    }

    channel.subscribe();

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `tables` es un array literal pasado por el padre, comparar por referencia rompería la suscripción en cada render
  }, [tables.join(",")]);

  return null;
}
