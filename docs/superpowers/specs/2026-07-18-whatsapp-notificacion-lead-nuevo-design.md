# WhatsApp — Notificación de lead nuevo al equipo (Fase 5c, pieza 1 de 4)

> Diseñado el 2026-07-18. Primera de cuatro piezas del roadmap de WhatsApp
> (orden acordado: 1. esta pieza → 2. automatizaciones por estado →
> 3. chatbot FAQ entrante → 4. broadcast/campañas).

## Contexto

Fase 5a (inbox de WhatsApp: webhook, conversaciones, plantillas, envío manual
desde `admin/whatsapp`) ya está construida y en el código, aunque nunca se
probó de punta a punta por falta de credenciales de Meta. Esta pieza reusa
esa infraestructura para agregar un caso nuevo: notificar automáticamente al
equipo de ventas por WhatsApp cuando llega un lead nuevo desde el cotizador
público, en paralelo al email que ya se envía.

Fase 5b (chatbot de IA para WhatsApp) queda explícitamente para el final,
según lo acordado con el cliente en el roadmap general — no se toca acá.

## Objetivo

Cuando `POST /api/cotizaciones` guarda un lead exitosamente, además del
email actual a `EMAIL_EQUIPO`, mandar un WhatsApp a uno o más números del
equipo con los datos clave del lead (nombre, tipo de evento, fecha,
teléfono).

## Restricción de la API de WhatsApp Business

Un mensaje saliente iniciado por el negocio (no en respuesta a algo que el
cliente escribió) **debe usar una plantilla pre-aprobada por Meta** si no
hay una ventana de 24h abierta con ese número. El número del equipo no
tiene garantía de ventana abierta al momento de recibir la notificación —
por lo tanto este mensaje **siempre** se manda como plantilla, nunca como
texto libre.

La plantilla todavía no existe en Meta Business Manager. Este diseño deja
el mecanismo listo y documenta exactamente qué crear ahí.

### Plantilla a registrar en Meta

| Campo | Valor |
|---|---|
| Nombre | `notificacion_lead_nuevo` |
| Categoría | Utility |
| Idioma | es |
| Cuerpo | `Nuevo lead: {{1}} — {{2}} el {{3}}. Tel: {{4}}. Revisa el CRM para más detalles.` |
| Variables (en orden) | 1. nombre del cliente · 2. tipo de evento · 3. fecha del evento (formateada) · 4. teléfono |

Una vez aprobada por Meta, se debe insertar una fila en la tabla existente
`whatsapp_plantillas` con `nombre = 'notificacion_lead_nuevo'` y el mismo
`cuerpo`/`idioma`, igual que cualquier otra plantilla que ya usa el inbox
manual. El código busca la plantilla por ese nombre en tiempo real — no hay
IDs hardcodeados.

## Arquitectura

### 1. `src/lib/whatsapp/enviar.ts` (nuevo)

Extrae la lógica de llamada a la Graph API que hoy vive duplicada dentro de
`src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`, en una
función reusable:

```ts
export async function enviarPlantillaWhatsapp(
  telefono: string,
  nombrePlantilla: string,
  variables: string[]
): Promise<{ ok: true; waMessageId?: string } | { ok: false; error: string }>
```

- Lee `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` de env. Si faltan,
  devuelve `{ ok: false }` sin lanzar excepción.
- Construye el `metaBody` tipo `template` (mismo shape que ya usa
  `mensajes/route.ts`) y hace el `fetch` a Graph API.
- No escribe en `whatsapp_mensajes` — esa tabla es para el historial del
  inbox conversacional; una notificación interna al equipo no es parte de
  una conversación con un cliente, así que no aplica.
- `mensajes/route.ts` se refactoriza para llamar a esta función en el caso
  `plantilla_id`, eliminando la duplicación.

### 2. Columna nueva en `configuracion_sitio`

```sql
ALTER TABLE configuracion_sitio
  ADD COLUMN whatsapp_numeros_notificacion TEXT[] DEFAULT '{}';
```

Reusa la tabla singleton de ajustes del sitio en vez de crear una tabla
nueva. Editable desde `admin/configuracion/sitio` (agregar un campo tipo
lista de teléfonos en `ConfiguracionSitioManager.tsx`, mismo patrón que
otros arrays/listas ya editables ahí). Arranca con un número, soporta N a
futuro sin cambios de esquema.

### 3. Hook en `POST /api/cotizaciones`

En `src/app/api/cotizaciones/route.ts`, dentro del mismo bloque `try/catch`
best-effort donde hoy se manda el email (después del insert exitoso, sin
bloquear la respuesta al cliente):

```ts
const config = await getConfiguracionSitio();
const numeros = config?.whatsapp_numeros_notificacion ?? [];

if (numeros.length > 0) {
  const { data: plantilla } = await admin
    .from("whatsapp_plantillas")
    .select("cuerpo")
    .eq("nombre", "notificacion_lead_nuevo")
    .maybeSingle();

  if (plantilla) {
    const variables = construirVariablesNotificacion(data);
    for (const numero of numeros) {
      const resultado = await enviarPlantillaWhatsapp(
        numero,
        "notificacion_lead_nuevo",
        variables
      );
      if (!resultado.ok) {
        console.error(`WhatsApp notificación falló para ${numero}:`, resultado.error);
      }
    }
  } else {
    console.warn("Plantilla notificacion_lead_nuevo no encontrada — probablemente aún no aprobada en Meta");
  }
}
```

`construirVariablesNotificacion(cotizacion)` es una función pura nueva en
el mismo archivo o en `src/lib/whatsapp/enviar.ts` que arma el array
`[nombre_cliente, tipo_evento, fecha_evento_formateada, telefono]` a partir
de los datos ya validados por Zod. Al ser pura (sin I/O), es la unidad más
fácil de verificar sin credenciales reales.

## Manejo de errores

Mismo patrón que el email existente: **100% best-effort, nunca bloquea ni
falla la respuesta al cliente del cotizador.**

| Caso | Comportamiento |
|---|---|
| Plantilla no existe aún (no aprobada en Meta) | Log de advertencia, se salta el envío completo |
| `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_PHONE_NUMBER_ID` faltantes | `enviarPlantillaWhatsapp` devuelve `{ ok: false }`, se loguea y sigue |
| Falla el fetch a Graph API para un número (red, rate limit, número inválido) | Se loguea ese número, el loop continúa con los siguientes números |
| Cualquier error de WhatsApp | Nunca produce 4xx/5xx en la respuesta de `POST /api/cotizaciones` |

## Testing

El repo no tiene test suite instalado (`package.json` solo tiene
`dev/build/start/lint`). No se instala Vitest solo para esta pieza — sería
agregar una dependencia nueva por una función chica.

**Verificación manual para v1:** enviar un lead de prueba desde `/cotizar`
en local, confirmar en la consola del servidor que:
1. Se encuentra o no la plantilla (según si ya se dio de alta en Supabase).
2. Se intenta el envío a cada número configurado.
3. La respuesta al cliente del cotizador llega bien independientemente del
   resultado de WhatsApp.

Si más adelante se construyen las piezas 2-4 del roadmap de WhatsApp y se
justifica una suite de tests real, se instala Vitest en ese momento y se
cubre todo el módulo `src/lib/whatsapp/` junto, no una vez por cada pieza.

## Fuera de alcance de esta pieza

- Automatizaciones por cambio de estado de cotización (pieza 2).
- Chatbot FAQ / respuestas automáticas a mensajes entrantes (pieza 3, Fase
  5b del roadmap general — explícitamente al final).
- Envío masivo / campañas (pieza 4).
- Registro de esta notificación en la tabla `actividades` — el email
  tampoco lo hace hoy, se mantiene la misma consistencia.
