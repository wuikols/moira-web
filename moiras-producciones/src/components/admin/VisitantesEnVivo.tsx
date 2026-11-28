"use client";

import { useSyncExternalStore } from "react";
import { Circle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

// AdminShell monta la página dos veces (escritorio y móvil) y Realtime admite
// un solo canal por topic: las instancias comparten una única suscripción.
let cantidadActual: number | null = null;
const oyentes = new Set<() => void>();
let cerrar: (() => void) | null = null;

function publicar(valor: number | null) {
  cantidadActual = valor;
  oyentes.forEach((avisar) => avisar());
}

function conectar(): () => void {
  const supabase = createClient();
  // Fallback por si crypto.randomUUID no está disponible en HTTP
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  let channel: ReturnType<typeof supabase.channel> | null = null;

  // El retraso deja que el unsubscribe de un montaje anterior llegue al
  // servidor antes del nuevo subscribe (Strict Mode / Fast Refresh).
  const timer = setTimeout(() => {
    const previo = supabase.getChannels().find((c) => c.topic === "realtime:visitantes-en-vivo");
    if (previo) void supabase.removeChannel(previo);

    const ch = supabase.channel("visitantes-en-vivo", { config: { presence: { key: `admin_${id}` } } });
    channel = ch;
    const contar = () =>
      publicar(Object.keys(ch.presenceState()).filter((k) => !k.startsWith("admin_")).length);

    ch.on("presence", { event: "sync" }, contar)
      .on("presence", { event: "join" }, contar)
      .on("presence", { event: "leave" }, contar)
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          publicar(cantidadActual ?? 0);
          void ch.track({ is_admin: true });
        }
      });
  }, 200);

  return () => {
    clearTimeout(timer);
    if (channel) void supabase.removeChannel(channel);
    cantidadActual = null;
  };
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  cerrar ??= conectar();
  return () => {
    oyentes.delete(avisar);
    if (oyentes.size === 0) {
      cerrar?.();
      cerrar = null;
    }
  };
}

/**
 * Cuenta en vivo cuántas personas están navegando el sitio público ahora
 * mismo, uniéndose al mismo canal de presencia que el sitio público usa
 * (ver VisitorTracker). No consulta la base de datos.
 */
export default function VisitantesEnVivo() {
  const cantidad = useSyncExternalStore(
    suscribir,
    () => cantidadActual,
    () => null
  );
  const isConnecting = cantidad === null;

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
