# Quitar la integración de WhatsApp con Meta (diseño aprobado)

**Intención:** el número vuelve a la app normal de WhatsApp. El CRM solo recibe mensajes
enviados desde el sitio web (cotizador y formulario de contacto).

## Objetivos
- Quitar del código: pestaña WhatsApp, plantillas, ajustes de WhatsApp, webhook, agente IA,
  cron de recordatorio, widget "sin leer", búsqueda y notificaciones en tiempo real de
  WhatsApp, números de notificación de lead y todo envío por la Cloud API.
- Mantener: enlaces `wa.me`, Mensajes web, correos de solicitud nueva, teléfono de usuarios
  y clientes, actividades históricas (sus etiquetas siguen visibles).

## No objetivos
- No borrar tablas, filas ni columnas en Supabase. El historial queda oculto.
- No cambiar el sitio público.

## Consecuencias aceptadas
Se pierden el aviso por WhatsApp de lead nuevo (queda el correo), el bot y los recordatorios.

## Enfoques
1. **Eliminar el código (elegido):** sin bot ni webhook activos, menos mantenimiento.
   Recuperable desde git.
2. Solo ocultar el menú: descartado, el bot y el webhook seguirían funcionando.

## Meta (manual, lo hace el usuario después de desplegar)
Quitar la suscripción del webhook, dar de baja el número de la Cloud API, registrarlo en la
app de WhatsApp y borrar las variables `WHATSAPP_*`, `OPENROUTER_API_KEY` y `GROQ_API_KEY`
en Vercel (confirmando antes que nada más las usa).

## A criterio de quien implemente
Dependencias y configuración de build que solo usaba el bot.
