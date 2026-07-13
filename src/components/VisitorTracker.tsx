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
    
    // React Strict Mode (dev) / Fast Refresh workaround:
    const existente = supabase.getChannels().find((ch) => ch.topic === "realtime:visitantes-en-vivo");
    if (existente) supabase.removeChannel(existente);

    const channel = supabase.channel("visitantes-en-vivo", {
      config: { presence: { key: sessionId } },
    });

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
