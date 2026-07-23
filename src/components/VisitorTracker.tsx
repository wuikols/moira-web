"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const SESSION_KEY = "moiras_session_id";

function generarIdSeguro(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Math.random().toString(36).substring(2, 15);
  }
}

function obtenerSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = generarIdSeguro();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    // Si sessionStorage está bloqueado (modo incógnito estricto),
    // generamos un ID efímero para la memoria de esta carga.
    return generarIdSeguro();
  }
}

/**
 * Registra una visita anónima (sin IP ni datos personales, solo un id de
 * sesión aleatorio) una vez por pestaña, y se une a un canal de presencia
 * de Supabase Realtime para que el panel admin pueda mostrar cuántas
 * personas están navegando el sitio en este momento.
 */
export default function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const sessionId = obtenerSessionId();
    try {
      const yaRegistrada = sessionStorage.getItem("moiras_visita_registrada");

      if (!yaRegistrada) {
        sessionStorage.setItem("moiras_visita_registrada", "1");
        fetch("/api/visitas", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, ruta: pathname }),
        }).catch(() => {});
      }
    } catch {
      // Ignorar si sessionStorage está bloqueado
    }

    const supabase = createClient();
    
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let isMounted = true;

    const timer = setTimeout(() => {
      if (!isMounted) return;

      channel = supabase.channel("visitantes-en-vivo", {
        config: {
          presence: {
            key: sessionId,
          },
        },
      });
      // Alias no-nulo: el callback de subscribe corre después, y TS no
      // puede asumir que `channel` (let, potencialmente null) siga
      // asignado para entonces — este const sí lo garantiza.
      const ch = channel;

      ch.subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          // Registramos al usuario en la presencia con un timestamp
          ch.track({
            online_at: new Date().toISOString(),
          });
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
