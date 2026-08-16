# WhatsApp: sidebar en vivo, notificaciones e indicador de escritura

Fecha: 2026-07-19

## Contexto

El módulo `/admin/whatsapp` hoy es una lista (página) que navega a una página
de detalle por conversación (`[id]/page.tsx`), todo Server Components sin
actualización en vivo — para ver un mensaje nuevo hay que refrescar. El
usuario pidió acercar la experiencia a WhatsApp Web: sidebar persistente,
actualización en vivo, notificaciones de escritorio, y que el bot "escriba"
con una demora natural antes de responder.

Se descartó de este alcance (quedan para diseñar después, son proyectos
independientes):
- Composer rico (emojis, archivos, ubicación, contactos, encuestas, eventos).
- Saludo del bot personalizado con el nombre del agente asignado.

## 1. Layout: sidebar + panel de chat

- Nuevo `src/app/admin/(protected)/whatsapp/layout.tsx`: Server Component que
  trae la lista de conversaciones (`whatsapp_conversaciones` + último mensaje)
  y el usuario actual (`auth.getUser()` + `usuarios_crm`), y renderiza
  `<WhatsappSidebar>` (columna fija ~320px) + `{children}` en un flex row que
  ocupa el alto disponible del panel admin.
- `page.tsx` (índice) pasa a ser un estado vacío: "Seleccioná una conversación".
- `[id]/page.tsx` pierde el header propio con flecha "atrás" y el
  `max-w-4xl` — ahora es el panel derecho, ocupa el espacio restante.
- El resto del admin (Dashboard, Clientes, etc.) no cambia — este layout
  aplica solo dentro de `/admin/whatsapp/*`.

## 2. Sidebar y chat en vivo (Supabase Realtime)

- `WhatsappSidebar` (Client Component) recibe la lista inicial + `currentUserId`
  como props, y se suscribe a Postgres changes de `whatsapp_conversaciones`
  (INSERT/UPDATE) y `whatsapp_mensajes` (INSERT) vía `createBrowserClient()`.
  Al llegar un evento: reordena por `updated_at`, actualiza el preview del
  último mensaje y el badge de no-leído — sin recargar la página.
- `WhatsappHilo` (el panel de chat) se suscribe además por `conversacion_id`
  a INSERT en `whatsapp_mensajes` y agrega el mensaje nuevo al estado local
  en vez de depender de `router.refresh()`.
- Si la suscripción realtime falla o se corta, la página sigue funcionando
  con los datos ya cargados — no es una dependencia dura, solo se pierde la
  actualización en vivo hasta reconectar (reintento automático del cliente
  de Supabase).

## 3. Notificaciones de escritorio

- Al entrar a `/admin/whatsapp` se pide permiso de notificaciones del
  navegador (`Notification.requestPermission()`) si no fue pedido antes.
  Alcanza con que la pestaña esté abierta (minimizada o de fondo) — no hay
  push real con navegador cerrado (mismo comportamiento que WhatsApp Web:
  no requiere Service Worker ni claves VAPID).
- Por cada mensaje **entrante** nuevo (nunca por mensajes salientes):
  - Si la conversación está **sin asignar** → notifica a todos los usuarios
    con el módulo abierto (evita perder leads nuevos, que siempre entran
    sin asignar).
  - Si está **asignada** → notifica solo al usuario asignado.
  - La notificación usa un ícono genérico (WhatsApp Business Cloud API no
    entrega foto de perfil del contacto — limitación de la plataforma, no
    del sistema), nombre/teléfono del contacto y preview del mensaje, con
    sonido corto. Click navega a esa conversación (`router.push` + `window.focus()`).
- Si el permiso es denegado, todo lo demás (sidebar y chat en vivo) sigue
  funcionando igual, solo sin el aviso de sistema operativo.
- La decisión de "a quién notificar" se hace en el cliente (comparando
  `asignado_a` contra el `currentUserId` de cada sesión conectada), no a
  nivel de base de datos — se extrae a una función pura `debeNotificar()`
  para poder testearla sola.

## 4. Indicador de "escribiendo..." + demora humana

Confirmado en la documentación de Meta: la Cloud API de WhatsApp soporta un
typing indicator real.

```
POST https://graph.facebook.com/<version>/<phone_number_id>/messages
{
  "messaging_product": "whatsapp",
  "status": "read",
  "message_id": "<wa_message_id del mensaje entrante>",
  "typing_indicator": { "type": "text" }
}
```

Desaparece cuando se manda la respuesta real o a los 25 segundos, lo que
pase primero.

- Nuevo `src/lib/whatsapp/marcarEscribiendo.ts`, función
  `marcarLeidoYEscribiendo(waMessageId: string): Promise<void>` — mismo
  estilo que `enviarTextoLibre` (nunca lanza, swallow de errores).
- En `procesarTurnoBot` (`responder.ts`): apenas se confirma que
  `modo === "agente_ia"` y se identifica el último mensaje entrante, se
  llama a `marcarLeidoYEscribiendo(ultimoMensaje.wa_message_id)` — hay que
  agregar `wa_message_id` al `select` de mensajes recientes.
- En `enviarYGuardarMensajeBot`: antes de llamar a `enviarTextoLibre`, espera
  un tiempo aleatorio entre 2000 y 4000 ms. Aplica a toda respuesta del bot
  (normal, escalamiento, creación de solicitud) porque todas pasan por esa
  misma función — no solo al camino feliz.
- Solo aplica en modo `agente_ia` — un mensaje manual del equipo no dispara
  el indicador (el humano no "actúa" instantáneo por diseño de la función).
- Margen de seguridad: worst case (media + segundo turno de tool-calling +
  demora) ronda los 10-15s, bien por debajo del límite de 25s de Meta.

## Testing

- `debeNotificar()` es lógica pura (branch de asignado/sin-asignar) — un
  test unitario chico (o `demo()`/assert) cubre los 3 casos: sin asignar,
  asignado a mí, asignado a otro.
- El resto (realtime, Notification API, typing indicator) es UI/integración
  con servicios externos — se verifica manualmente en el navegador y con un
  mensaje real de WhatsApp, no con tests automatizados.
