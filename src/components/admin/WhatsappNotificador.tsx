"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface ConversacionBasica {
  id: string;
  asignado_a?: string;
  nombre_contacto?: string;
  telefono_cliente: string;
}

interface MensajeEntrantePayload {
  conversacion_id: string;
  direccion: string;
  tipo: string;
  contenido?: string;
}

/** true si nadie es responsable todavía (evita perder leads sin asignar) o
 *  si el responsable es el usuario actual. */
function debeNotificar(asignadoA: string | undefined, currentUserId: string): boolean {
  return !asignadoA || asignadoA === currentUserId;
}

function reproducirBeep(): void {
  try {
    const AudioContextCtor =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioContextCtor();
    const oscilador = ctx.createOscillator();
    const ganancia = ctx.createGain();
    oscilador.frequency.value = 880;
    ganancia.gain.setValueAtTime(0.15, ctx.currentTime);
    ganancia.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    oscilador.connect(ganancia);
    ganancia.connect(ctx.destination);
    oscilador.start();
    oscilador.stop(ctx.currentTime + 0.3);
  } catch {
    // Autoplay bloqueado u API no disponible — sin sonido, no es crítico.
  }
}

/**
 * Sin salida visual. Pide permiso de notificaciones al montar, mantiene un
 * mapa en memoria de conversación → asignado (se resincroniza solo con cada
 * prop nueva, que ya llega actualizada por el RealtimeRefresher del layout),
 * y se suscribe aparte a los INSERT de whatsapp_mensajes porque necesita el
 * contenido del mensaje al instante para armar la notificación — el
 * refresher genérico solo avisa "algo cambió", no trae el payload.
 */
export default function WhatsappNotificador({
  conversaciones,
  currentUserId,
}: {
  conversaciones: ConversacionBasica[];
  currentUserId: string;
}) {
  const router = useRouter();
  const mapaRef = useRef(new Map<string, ConversacionBasica>());

  useEffect(() => {
    mapaRef.current = new Map(conversaciones.map((c) => [c.id, c]));
  }, [conversaciones]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!("Notification" in window)) return;

    const supabase = createClient();
    const topic = "whatsapp-notificador";
    const existente = supabase.getChannels().find((ch) => ch.topic === `realtime:${topic}`);
    if (existente) supabase.removeChannel(existente);

    const channel = supabase.channel(topic).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "whatsapp_mensajes" },
      (payload) => {
        const fila = payload.new as MensajeEntrantePayload;
        if (fila.direccion !== "entrante") return;

        const conversacion = mapaRef.current.get(fila.conversacion_id);
        // Conversación recién creada que el mapa todavía no vio — se pierde
        // esta notificación puntual, se resuelve solo en el próximo refresh.
        if (!conversacion) return;
        if (Notification.permission !== "granted") return;
        if (!debeNotificar(conversacion.asignado_a, currentUserId)) return;

        const titulo = conversacion.nombre_contacto || conversacion.telefono_cliente;
        const cuerpo = fila.contenido ?? `[${fila.tipo}]`;

        try {
          const notif = new Notification(titulo, { body: cuerpo, icon: "/api/logo/oscuro" });
          notif.onclick = () => {
            window.focus();
            router.push(`/admin/whatsapp/${fila.conversacion_id}`);
            notif.close();
          };
        } catch (err) {
          console.error("Error mostrando notificación de WhatsApp:", err);
        }

        reproducirBeep();
      }
    );

    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, router]);

  return null;
}
