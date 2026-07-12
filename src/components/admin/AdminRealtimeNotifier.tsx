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
                onClick: () => routerRef.current.push(`/admin/mensajes`),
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
                onClick: () => routerRef.current.push(`/admin/whatsapp/${w.conversacion_id}`),
              },
            });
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
