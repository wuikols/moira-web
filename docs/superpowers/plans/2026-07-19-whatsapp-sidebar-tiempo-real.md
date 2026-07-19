# WhatsApp: sidebar en vivo, notificaciones y typing indicator — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El módulo `/admin/whatsapp` pasa a tener sidebar de chats persistente
con actualización en vivo (sin refrescar), notificaciones de escritorio para
mensajes entrantes, y el bot muestra "escribiendo..." con una demora humana
antes de responder.

**Architecture:** Reutiliza el `RealtimeRefresher` genérico ya existente
(`src/components/admin/RealtimeRefresher.tsx`) montado con alcance acotado al
módulo WhatsApp, para que sidebar y chat se refresquen solos vía
`router.refresh()` sin escribir suscripciones nuevas para eso. Solo se agrega
una suscripción Realtime propia y chica en un componente invisible
(`WhatsappNotificador`) para las notificaciones de escritorio, porque esas sí
necesitan el contenido del mensaje al instante, no solo un aviso de "algo
cambió". El typing indicator es una llamada directa a la Graph API de Meta
desde el orquestador del bot.

**Tech Stack:** Next.js 16 App Router, Supabase Realtime (`postgres_changes`),
Notification API del navegador, Web Audio API (beep sin archivo de audio),
WhatsApp Cloud API (`typing_indicator`).

## Global Constraints

- Server Components por defecto; solo `"use client"` donde haga falta
  interactividad (Notification API, Web Audio, `usePathname`).
- `pnpm build` debe compilar sin errores de TypeScript al final de cada tarea
  (`npx tsc --noEmit` como chequeo rápido durante el desarrollo).
- RLS sigue activo — ninguna tarea la desactiva ni la bypassea.
- No hay framework de tests en el repo (no vitest/jest) — la verificación es
  `tsc --noEmit` + prueba manual en el navegador/WhatsApp real, como se ha
  hecho el resto de este módulo.
- Mobile-first no aplica acá (panel admin es desktop-first ya en el resto
  del CRM), pero no romper el layout responsive existente del admin shell.

---

## Task 1: Typing indicator — helper de Graph API

**Files:**
- Create: `src/lib/whatsapp/marcarEscribiendo.ts`

**Interfaces:**
- Produces: `marcarLeidoYEscribiendo(waMessageId: string): Promise<void>` —
  usado por Task 2.

- [ ] **Step 1: Crear el helper**

```typescript
const GRAPH_API_VERSION = "v21.0";

/**
 * Marca un mensaje entrante como leído y activa el indicador de
 * "escribiendo..." en WhatsApp del lado del cliente. Documentado en
 * https://developers.facebook.com/docs/whatsapp/cloud-api/typing-indicators —
 * desaparece cuando mandamos la respuesta real o a los 25 segundos, lo que
 * pase primero. Nunca lanza: es un best-effort que no debe frenar el turno
 * del bot si falla.
 */
export async function marcarLeidoYEscribiendo(waMessageId: string): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return;

  try {
    await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        status: "read",
        message_id: waMessageId,
        typing_indicator: { type: "text" },
      }),
    });
  } catch (err) {
    console.error("Error activando el indicador de escribiendo de WhatsApp:", err);
  }
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: sin salida (sin errores).

- [ ] **Step 3: Commit**

```bash
git add src/lib/whatsapp/marcarEscribiendo.ts
git commit -m "feat: agregar helper de typing indicator de WhatsApp Cloud API"
```

---

## Task 2: Wire typing indicator + demora humana en el orquestador del bot

**Files:**
- Modify: `src/lib/whatsapp/agente/responder.ts`

**Interfaces:**
- Consumes: `marcarLeidoYEscribiendo(waMessageId: string): Promise<void>` (Task 1).

- [ ] **Step 1: Agregar `wa_message_id` al select de mensajes recientes**

En `procesarTurnoBot`, el select de `whatsapp_mensajes` hoy es:

```typescript
  const { data: mensajesRecientes } = await admin
    .from("whatsapp_mensajes")
    .select("direccion, tipo, contenido")
    .eq("conversacion_id", conversacionId)
    .order("created_at", { ascending: false })
    .limit(MAX_MENSAJES_HISTORIAL);
```

Cambiar a:

```typescript
  const { data: mensajesRecientes } = await admin
    .from("whatsapp_mensajes")
    .select("direccion, tipo, contenido, wa_message_id")
    .eq("conversacion_id", conversacionId)
    .order("created_at", { ascending: false })
    .limit(MAX_MENSAJES_HISTORIAL);
```

- [ ] **Step 2: Importar el helper y llamarlo apenas se confirma el turno**

Agregar el import junto a los demás en la parte superior del archivo:

```typescript
import { marcarLeidoYEscribiendo } from "@/lib/whatsapp/marcarEscribiendo";
```

Justo después de esta línea existente (la que confirma que hay un mensaje
entrante nuevo a procesar):

```typescript
  const ultimoMensaje = historial[historial.length - 1];
  if (!ultimoMensaje || ultimoMensaje.direccion !== "entrante") return;
```

agregar:

```typescript
  if (ultimoMensaje.wa_message_id) {
    await marcarLeidoYEscribiendo(ultimoMensaje.wa_message_id);
  }
```

- [ ] **Step 3: Agregar la demora humana antes de mandar cualquier respuesta**

En `enviarYGuardarMensajeBot`, agregar la espera antes de `enviarTextoLibre`:

```typescript
async function enviarYGuardarMensajeBot(
  admin: SupabaseClient,
  conversacionId: string,
  telefono: string,
  texto: string
): Promise<void> {
  // Demora aleatoria de 2-4s para que la respuesta no se sienta instantánea —
  // el indicador de "escribiendo..." de WhatsApp se ve durante este tiempo.
  await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 2000));

  const resultado = await enviarTextoLibre(telefono, texto);
  const { error } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: conversacionId,
    wa_message_id: resultado.ok ? resultado.waMessageId : undefined,
    direccion: "saliente",
    tipo: "texto",
    contenido: texto,
    estado_entrega: resultado.ok ? "enviado" : "fallido",
  });
  if (error) {
    console.error("Error guardando mensaje saliente del bot:", error);
  }
}
```

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: sin salida.

- [ ] **Step 5: Verificación manual**

Mandar un mensaje de texto al número de WhatsApp del bot (con la
conversación en modo `agente_ia`) y confirmar en el teléfono: aparece
"escribiendo..." y la respuesta tarda unos segundos en llegar (no es
instantánea).

- [ ] **Step 6: Commit**

```bash
git add src/lib/whatsapp/agente/responder.ts
git commit -m "feat: activar typing indicator y demora humana antes de responder"
```

---

## Task 3: Layout del módulo WhatsApp con sidebar de chats

**Files:**
- Create: `src/app/admin/(protected)/whatsapp/layout.tsx`
- Create: `src/components/admin/WhatsappSidebarLista.tsx`
- Modify: `src/app/admin/(protected)/whatsapp/page.tsx`

**Interfaces:**
- Produces: `WhatsappSidebarLista` recibe
  `conversaciones: (WhatsappConversacion & { ultimoMensaje?: Pick<WhatsappMensaje, "contenido"|"tipo"|"direccion"|"created_at"> })[]`
  — usado también como base de datos para Task 5.

- [ ] **Step 1: Crear el componente de la lista (sidebar)**

```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConUltimo = WhatsappConversacion & {
  ultimoMensaje?: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">;
};

export default function WhatsappSidebarLista({
  conversaciones,
}: {
  conversaciones: ConversacionConUltimo[];
}) {
  const pathname = usePathname();

  return (
    <div className="w-80 shrink-0 border-r border-border bg-card overflow-y-auto h-full">
      {conversaciones.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground px-4">
          <MessageCircle className="h-8 w-8 mx-auto mb-3" />
          <p>Aún no hay conversaciones de WhatsApp.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {conversaciones.map((c) => {
            const activo = pathname === `/admin/whatsapp/${c.id}`;
            const ultimo = c.ultimoMensaje;
            return (
              <Link
                key={c.id}
                href={`/admin/whatsapp/${c.id}`}
                className={cn(
                  "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                  activo ? "bg-primary/10" : "hover:bg-muted/50"
                )}
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate flex items-center gap-2">
                    {c.nombre_contacto || c.telefono_cliente}
                    {!c.leido && (
                      <span className="h-2 w-2 rounded-full bg-primary shrink-0" aria-label="No leído" />
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {ultimo
                      ? ultimo.direccion === "saliente"
                        ? `Tú: ${ultimo.contenido ?? `[${ultimo.tipo}]`}`
                        : (ultimo.contenido ?? `[${ultimo.tipo}]`)
                      : "Sin mensajes"}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                  {formatDate(c.updated_at)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Crear el layout del módulo**

```typescript
import { createClient } from "@/lib/supabase/server";
import RealtimeRefresher from "@/components/admin/RealtimeRefresher";
import WhatsappSidebarLista from "@/components/admin/WhatsappSidebarLista";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConMensajes = WhatsappConversacion & {
  whatsapp_mensajes: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">[];
};

export default async function WhatsappLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const { data } = await supabase
    .from("whatsapp_conversaciones")
    .select("*, whatsapp_mensajes(contenido, tipo, direccion, created_at)")
    .order("updated_at", { ascending: false });

  const conversaciones = ((data ?? []) as ConversacionConMensajes[]).map((c) => {
    const { whatsapp_mensajes, ...resto } = c;
    const ultimoMensaje = [...whatsapp_mensajes].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    return { ...resto, ultimoMensaje };
  });

  return (
    <>
      <RealtimeRefresher tables={["whatsapp_conversaciones", "whatsapp_mensajes"]} />
      <div className="flex h-[calc(100vh-4rem)] -m-6 md:-m-8">
        <WhatsappSidebarLista conversaciones={conversaciones} />
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </>
  );
}
```

Nota: el `-m-6 md:-m-8` compensa exactamente el padding real de `<main>` en
`AdminShell.tsx` (`p-6 md:p-8` en desktop, confirmado en el código — el
breakpoint es `md:`, no `lg:`), para que el sidebar llegue hasta el borde del
panel.

- [ ] **Step 3: Convertir la página índice en estado vacío**

Reemplazar todo el contenido de
`src/app/admin/(protected)/whatsapp/page.tsx` por:

```typescript
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";

export const metadata: Metadata = { title: "WhatsApp | Admin" };

export default function WhatsappPage() {
  return (
    <div className="h-full flex items-center justify-center text-center text-muted-foreground">
      <div>
        <MessageCircle className="h-10 w-10 mx-auto mb-3" />
        <p>Seleccioná una conversación de la lista.</p>
      </div>
    </div>
  );
}
```

(El link a "Plantillas" que estaba en esta página se agrega en Task 4, junto
al header del panel de chat, para no perderlo.)

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: sin salida.

- [ ] **Step 5: Verificación manual**

`pnpm dev`, entrar a `/admin/whatsapp` — se ve el sidebar con la lista a la
izquierda y el estado vacío a la derecha. Confirmar que el resto del admin
(Dashboard, Clientes) se ve exactamente igual que antes.

- [ ] **Step 6: Commit**

```bash
git add src/app/admin/\(protected\)/whatsapp/layout.tsx src/components/admin/WhatsappSidebarLista.tsx src/app/admin/\(protected\)/whatsapp/page.tsx
git commit -m "feat: sidebar persistente de conversaciones en el modulo WhatsApp"
```

---

## Task 4: Simplificar la página de detalle para el layout con sidebar

**Files:**
- Modify: `src/app/admin/(protected)/whatsapp/[id]/page.tsx`

**Interfaces:**
- Consumes: `WhatsappHilo` (sin cambios, ya existente).

- [ ] **Step 1: Quitar el header con flecha "atrás" y el `max-w-4xl`, agregar el link a Plantillas**

Reemplazar el `return` completo de `WhatsappConversacionPage` (todo lo que
está después de la carga de `usuarios`) por:

```typescript
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {(conversacion as WhatsappConversacion).nombre_contacto ||
              (conversacion as WhatsappConversacion).telefono_cliente}
          </h1>
          <p className="text-sm text-muted-foreground">
            {(conversacion as WhatsappConversacion).telefono_cliente}
          </p>
        </div>
        <Link
          href="/admin/whatsapp/plantillas"
          className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          Plantillas
        </Link>
      </div>

      <WhatsappHilo
        conversacion={conversacion as WhatsappConversacion}
        mensajesIniciales={(mensajes ?? []) as WhatsappMensaje[]}
        plantillas={(plantillas ?? []) as WhatsappPlantilla[]}
        usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
      />
    </div>
  );
```

El import de `ArrowLeft` de `lucide-react` queda sin uso — borrar esa línea
de import. El import de `Link` se mantiene (ahora apunta a Plantillas en vez
de "atrás").

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: sin salida (confirma que no quedó el import de `ArrowLeft` sin usar
generando error de lint/build — si `pnpm build` corriera con
`no-unused-vars` como error, `tsc --noEmit` no lo detecta; correr también
`npx eslint src/app/admin/\(protected\)/whatsapp/\[id\]/page.tsx` para
confirmarlo).

- [ ] **Step 3: Verificación manual**

Entrar a una conversación desde el sidebar — se ve el chat sin el botón de
volver (ya no hace falta, el sidebar sigue ahí), con el link a Plantillas
arriba a la derecha.

- [ ] **Step 4: Commit**

```bash
git add "src/app/admin/(protected)/whatsapp/[id]/page.tsx"
git commit -m "feat: adaptar panel de chat de WhatsApp al layout con sidebar"
```

---

## Task 5: Notificaciones de escritorio para mensajes entrantes

**Files:**
- Create: `src/components/admin/WhatsappNotificador.tsx`
- Modify: `src/app/admin/(protected)/whatsapp/layout.tsx`

**Interfaces:**
- Consumes: `conversaciones` (misma lista ya cargada en Task 3, se le agrega
  el `currentUserId`).

- [ ] **Step 1: Crear el componente notificador**

```typescript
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
    const AudioContextCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
```

- [ ] **Step 2: Montar el notificador en el layout**

En `src/app/admin/(protected)/whatsapp/layout.tsx`, agregar el import:

```typescript
import WhatsappNotificador from "@/components/admin/WhatsappNotificador";
```

Obtener el usuario actual junto a la query de conversaciones:

```typescript
  const {
    data: { user },
  } = await supabase.auth.getUser();
```

Y en el JSX, montar el notificador junto al `RealtimeRefresher` (antes del
`div` del sidebar):

```typescript
      <RealtimeRefresher tables={["whatsapp_conversaciones", "whatsapp_mensajes"]} />
      {user && (
        <WhatsappNotificador
          conversaciones={conversaciones.map((c) => ({
            id: c.id,
            asignado_a: c.asignado_a,
            nombre_contacto: c.nombre_contacto,
            telefono_cliente: c.telefono_cliente,
          }))}
          currentUserId={user.id}
        />
      )}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: sin salida.

- [ ] **Step 4: Verificación manual**

Con `/admin/whatsapp` abierto y permiso de notificaciones concedido, mandar
un mensaje de WhatsApp real al número del bot desde otro teléfono:
1. Sin ninguna conversación asignada → debe aparecer la notificación de
   escritorio con sonido.
2. Asignar esa conversación a otro usuario (no el que tiene el panel
   abierto) y mandar otro mensaje → NO debe notificar a este usuario.
3. Asignarla al usuario actual y mandar otro mensaje → sí debe notificar.
4. Click en la notificación → navega a esa conversación.

- [ ] **Step 5: Commit**

```bash
git add src/components/admin/WhatsappNotificador.tsx "src/app/admin/(protected)/whatsapp/layout.tsx"
git commit -m "feat: notificaciones de escritorio para mensajes entrantes de WhatsApp"
```

---

## Self-Review Notes

- **Cobertura del spec:** layout+sidebar (Task 3), tiempo real de sidebar y
  chat vía refresher reutilizado (Task 3, sin tocar `WhatsappHilo.tsx` — ya
  reacciona solo a `mensajesIniciales` nuevo), notificaciones con regla
  asignado/sin-asignar (Task 5), typing indicator + demora humana (Task 1-2).
  Todo cubierto.
- **Fuera de alcance confirmado con el usuario:** composer rico y saludo
  personalizado por agente asignado — no tienen tarea acá, quedan para specs
  aparte.
- Padding de `AdminShell` verificado contra el código (`p-6 md:p-8`) — el
  valor del Task 3 ya está confirmado, no es un supuesto.
