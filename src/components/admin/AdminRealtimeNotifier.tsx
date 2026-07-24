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

interface PropuestaRow {
  id: string;
  cotizacion_id: string;
  numero_version: number;
  estado: "enviada" | "vista" | "aprobada" | "rechazada";
}

interface ContratoRow {
  id: string;
  cotizacion_id: string;
  numero_version: number;
  estado: "generado" | "firmado";
}

interface RfqRow {
  id: string;
  proyecto_id: string;
  estado: "borrador" | "enviada" | "respondida" | "cerrada";
}

interface OrdenCompraRow {
  id: string;
  proyecto_id: string;
  estado: "borrador" | "enviada" | "confirmada" | "cancelada";
}

interface WhatsappMensajeRow {
  id: string;
  conversacion_id: string;
  direccion: "entrante" | "saliente";
  tipo: string;
  contenido?: string;
}

/** true si nadie es responsable todavía (evita perder leads sin asignar) o
 *  si el responsable es el usuario actual. */
function debeNotificar(asignadoA: string | null | undefined, currentUserId: string): boolean {
  return !asignadoA || asignadoA === currentUserId;
}

const CANAL_VISIBILIDAD = "moiras-admin-visibilidad";

/**
 * Cada pestaña del admin corre su propia instancia de este componente — mirar
 * solo el document.visibilityState de la pestaña actual no alcanza: si el
 * usuario tiene 2 pestañas abiertas y una está en segundo plano, esa pestaña
 * de fondo ve su PROPIO visibilityState "hidden" y dispara igual la
 * notificación de escritorio, aunque la otra pestaña (visible) ya mostró el
 * toast — se percibe como "las dos aparecen a la vez" aunque cada pestaña
 * decida bien por separado. Se pregunta por BroadcastChannel si ALGUNA
 * pestaña de la app está visible ahora mismo antes de notificar.
 */
function iniciarRespuestaVisibilidad(): () => void {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const canal = new BroadcastChannel(CANAL_VISIBILIDAD);
  const onMessage = (e: MessageEvent) => {
    if (e.data === "hay-alguien-visible?" && document.visibilityState === "visible") {
      canal.postMessage("si-estoy-visible");
    }
  };
  canal.addEventListener("message", onMessage);
  return () => {
    canal.removeEventListener("message", onMessage);
    canal.close();
  };
}

/** true si esta pestaña u otra pestaña de la app está visible ahora mismo. */
function hayPestanaVisible(timeoutMs = 200): Promise<boolean> {
  if (document.visibilityState === "visible") return Promise.resolve(true);
  if (typeof BroadcastChannel === "undefined") return Promise.resolve(false);

  return new Promise((resolve) => {
    const canal = new BroadcastChannel(CANAL_VISIBILIDAD);
    let resuelto = false;
    const finalizar = (valor: boolean) => {
      if (resuelto) return;
      resuelto = true;
      canal.close();
      resolve(valor);
    };
    canal.addEventListener("message", (e) => {
      if (e.data === "si-estoy-visible") finalizar(true);
    });
    canal.postMessage("hay-alguien-visible?");
    setTimeout(() => finalizar(false), timeoutMs);
  });
}

/**
 * Consulta al vuelo quién tiene asignada la conversación (el broadcast del
 * mensaje no trae ese dato) y dispara la notificación de escritorio + sonido
 * si corresponde. Nunca lanza — un fallo acá no debe romper el resto de la
 * app en tiempo real.
 *
 * Si la pestaña del CRM está visible, el toast ya avisa — la notificación de
 * escritorio solo se muestra cuando el usuario está mirando otra pestaña o
 * app, para no duplicar el aviso.
 */
async function notificarEscritorioWhatsapp(
  mensaje: WhatsappMensajeRow,
  currentUserId: string,
  router: ReturnType<typeof useRouter>
): Promise<void> {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (await hayPestanaVisible()) return;

  try {
    const supabase = createClient();
    const { data: conversacion } = await supabase
      .from("whatsapp_conversaciones")
      .select("asignado_a, nombre_contacto, telefono_cliente")
      .eq("id", mensaje.conversacion_id)
      .single();

    if (!conversacion || !debeNotificar(conversacion.asignado_a, currentUserId)) return;

    const titulo = conversacion.nombre_contacto || conversacion.telefono_cliente;
    const cuerpo = mensaje.contenido ?? `[${mensaje.tipo}]`;

    const notif = new Notification(titulo, { body: cuerpo, icon: "/api/logo/oscuro" });
    notif.onclick = () => {
      window.focus();
      router.push(`/admin/mensajeria/whatsapp/${mensaje.conversacion_id}`);
      notif.close();
    };
    reproducirBeep();
  } catch (err) {
    console.error("Error mostrando notificación de escritorio de WhatsApp:", err);
  }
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

interface BroadcastChangePayload {
  payload: {
    table: string;
    record:
      | Cotizacion
      | MensajeContactoRow
      | PropuestaRow
      | ContratoRow
      | RfqRow
      | OrdenCompraRow
      | WhatsappMensajeRow;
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
export default function AdminRealtimeNotifier({ currentUserId }: { currentUserId: string }) {
  const router = useRouter();
  const routerRef = useRef(router);
  const currentUserIdRef = useRef(currentUserId);

  // El efecto de suscripción de abajo corre una sola vez (deps []) para no
  // reabrir el canal de Realtime en cada render — así que lee siempre estos
  // refs en vez de las props directas, para no quedarse con valores viejos.
  useEffect(() => {
    routerRef.current = router;
    currentUserIdRef.current = currentUserId;
  }, [router, currentUserId]);

  useEffect(() => iniciarRespuestaVisibilidad(), []);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      void Notification.requestPermission();
    }
  }, []);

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

      // Strict Mode (dev) / Fast Refresh puede re-montar antes de que el
      // cleanup anterior termine de desuscribir el mismo topic — sin esto,
      // el segundo .subscribe() revienta con "cannot add ... after subscribe()".
      const existente = supabase.getChannels().find((ch) => ch.topic === "realtime:admin-notificaciones");
      if (existente) supabase.removeChannel(existente);

      channel = supabase
        .channel("admin-notificaciones", { config: { private: true } })
        .on("broadcast", { event: "INSERT" }, (message) => {
          const { table, record } = (message as unknown as BroadcastChangePayload).payload;

          if (table === "cotizaciones") {
            const c = record as Cotizacion;
            sileo.info({
              title: "Nueva solicitud",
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
                onClick: () => routerRef.current.push(`/admin/mensajeria/mensajes-web`),
              },
            });
          } else if (table === "whatsapp_mensajes") {
            const w = record as WhatsappMensajeRow;
            if (w.direccion !== "entrante") {
              routerRef.current.refresh();
              return;
            }
            sileo.info({
              title: "Nuevo mensaje de WhatsApp",
              description: w.contenido?.slice(0, 80) ?? `[${w.tipo}]`,
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/mensajeria/whatsapp/${w.conversacion_id}`),
              },
            });
            void notificarEscritorioWhatsapp(w, currentUserIdRef.current, routerRef.current);
          }

          routerRef.current.refresh();
        })
        .on("broadcast", { event: "UPDATE" }, (message) => {
          const { table, record } = (message as unknown as BroadcastChangePayload).payload;

          if (table === "propuestas") {
            const p = record as PropuestaRow;
            if (p.estado !== "aprobada" && p.estado !== "rechazada") return;

            sileo[p.estado === "aprobada" ? "success" : "warning"]({
              title: p.estado === "aprobada" ? "¡Cotización aprobada!" : "Cotización rechazada",
              description: `Versión ${p.numero_version}`,
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/cotizaciones/${p.cotizacion_id}`),
              },
            });
            routerRef.current.refresh();
          } else if (table === "contratos") {
            const c = record as ContratoRow;
            if (c.estado !== "firmado") return;

            sileo.success({
              title: "¡Contrato firmado!",
              description: `Versión ${c.numero_version}`,
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/cotizaciones/${c.cotizacion_id}`),
              },
            });
            routerRef.current.refresh();
          } else if (table === "rfqs") {
            const r = record as RfqRow;
            if (r.estado !== "respondida") return;

            sileo.info({
              title: "Proveedor respondió una cotización",
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/proyectos/${r.proyecto_id}`),
              },
            });
            routerRef.current.refresh();
          } else if (table === "ordenes_compra") {
            const oc = record as OrdenCompraRow;
            if (oc.estado !== "confirmada" && oc.estado !== "cancelada") return;

            sileo[oc.estado === "confirmada" ? "success" : "warning"]({
              title: oc.estado === "confirmada" ? "Orden de compra confirmada" : "Orden de compra cancelada",
              button: {
                title: "Ver",
                onClick: () => routerRef.current.push(`/admin/proyectos/${oc.proyecto_id}`),
              },
            });
            routerRef.current.refresh();
          }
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
