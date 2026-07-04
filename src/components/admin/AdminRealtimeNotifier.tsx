"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { createClient } from "@/lib/supabase/client";
import type { Cotizacion } from "@/types";

interface MensajeContactoRow {
  id: string;
  nombre: string;
  mensaje: string;
}

interface BroadcastChangePayload {
  payload: {
    table: string;
    record: Cotizacion | MensajeContactoRow;
  };
}

/**
 * Escucha en tiempo real nuevas cotizaciones y mensajes de contacto y avisa
 * con un toast — igual que las notificaciones de WhatsApp Web — además de
 * refrescar la página actual para que las listas se actualicen solas, sin
 * recargar.
 *
 * Usa Broadcast (vía un trigger en la base de datos que llama a
 * realtime.broadcast_changes) en vez de Postgres Changes: es el patrón que
 * Supabase recomienda actualmente, y Postgres Changes no entregó eventos de
 * forma consistente en pruebas para este proyecto.
 */
export default function AdminRealtimeNotifier() {
  const router = useRouter();
  const routerRef = useRef(router);
  routerRef.current = router;

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelado = false;

    (async () => {
      // setAuth debe completarse ANTES de suscribirse: el canal privado
      // autoriza con el JWT que setAuth() envía, así que suscribirse antes
      // de que termine deja al canal sin autorización y no recibe nada.
      await supabase.realtime.setAuth();
      if (cancelado) return;

      channel = supabase
        .channel("admin-notificaciones", { config: { private: true } })
        .on("broadcast", { event: "INSERT" }, (message) => {
          const { table, record } = (message as unknown as BroadcastChangePayload).payload;

          if (table === "cotizaciones") {
            const c = record as Cotizacion;
            sileo.info({
              title: "Nueva cotización",
              description: `${c.nombre_cliente} — ${c.tipo_evento}`,
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/cotizaciones/${c.id}`),
              },
            });
          } else if (table === "mensajes_contacto") {
            const m = record as MensajeContactoRow;
            sileo.info({
              title: "Nuevo mensaje de contacto",
              description: `${m.nombre}: ${m.mensaje.slice(0, 80)}${m.mensaje.length > 80 ? "…" : ""}`,
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/mensajes`),
              },
            });
          }

          routerRef.current.refresh();
        })
        .subscribe();
    })();

    return () => {
      cancelado = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return null;
}
