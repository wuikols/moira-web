# Diseño: Agente de IA para WhatsApp (Fase 5b)

> Documento de planificación de producto/arquitectura. NO implementado todavía.
> Generado vía `/brainstorming` el 2026-07-19, con la Fase 5a (inbox WhatsApp humano)
> ya funcionando en producción y probada de punta a punta el mismo día.

## 0. Objetivo y contexto

Hoy, cuando un cliente escribe por WhatsApp, el mensaje llega al panel (`/admin/whatsapp`)
y un humano debe responder manualmente. El objetivo de esta fase es que un agente de IA
responda primero, automáticamente, haciendo el trabajo de triaje inicial que hoy hace un
vendedor: entender qué necesita el cliente, responder preguntas frecuentes, y recopilar los
datos de un evento (los mismos que pide el cotizador web de 8 pasos) para crear la Solicitud
sin intervención humana — escalando a un humano cuando corresponda.

**Decisión de terminología confirmada con el cliente:** el bot crea **Solicitudes** (datos del
evento, sin precio — igual que el cotizador web), nunca **Cotizaciones** (el presupuesto con
precios, que sigue siendo trabajo exclusivo del vendedor). No existe hoy un catálogo de precios
automatizable, así que cotizar con precios queda fuera de alcance.

## 1. Decisiones de producto (cerradas con el cliente, no reabrir)

| # | Decisión | Detalle |
|---|----------|---------|
| 1 | El bot responde siempre primero | Ninguna espera de aprobación humana antes de contestar — el bot contesta al toque, 24/7. |
| 2 | Rol del bot | Triaje + FAQs + recopilar datos del evento + crear la Solicitud cuando están todos los datos y el consentimiento. |
| 3 | Escalar a humano | Automático cuando: el cliente lo pide (palabra clave), el bot falla 2 veces seguidas, o el bot no entiende. |
| 4 | Control humano de pausa/reanudación | Interruptor visible en el hilo de cada conversación en `/admin/whatsapp/[id]` (\"Bot activo\" / \"Tomaste el control\"). |
| 5 | Auto-pausa de seguridad | Si un humano manda un mensaje manual mientras el bot sigue activo en esa conversación, el bot se apaga solo (además del interruptor). Evita que alguien olvide apagarlo y el bot contradiga al humano. |
| 6 | Proveedor de IA | NVIDIA NIM (modelo Nemotron), capa gratuita. Elegido a sabiendas de sus límites de uso y que sus términos son de evaluación, no un SLA de producción garantizado — ver sección 6 (riesgos) y el diseño de reintentos/fallback. |
| 7 | Nivel de conversación | Mínimo/funcional, no charla abierta — el bot sigue un objetivo claro (recopilar datos, responder FAQ), no simula una personalidad conversacional compleja. |
| 8 | Arquitectura de decisión | El modelo de IA decide qué hacer en cada turno usando "herramientas" (tool calling) — ver sección 2 — en vez de un guion rígido de preguntas fijas. Se aceptó el riesgo de que un modelo gratuito no siempre soporte bien tool calling, a cambio de las barreras de seguridad de la sección 3. |
| 9 | Multimedia | El bot **sí** entiende audio (se transcribe a texto) y fotos/video (se describen con un modelo de visión) — no escala automáticamente solo por el tipo de mensaje. Esto suma proveedores gratuitos adicionales (más puntos de falla), aceptado con la misma red de seguridad de fallos. |
| 10 | Edición de mensajes del bot | Se pueden corregir errores de tipeo/gramática en el historial **después** de enviados — no hay revisión humana antes de enviar (mantiene el punto 1). |
| 11 | Consentimiento legal (Ley 21.719) | El bot pide consentimiento explícito por texto ("responde SI para continuar") antes de crear la Solicitud — equivalente al checkbox del cotizador web, adaptado a chat. |
| 12 | Alcance de la Solicitud creada | Solo Solicitud (sin precios) — igual que las que llegan por el sitio web. Nunca arma una Cotización con precios. |

**Fuera de alcance explícito de esta fase** (anotado, no se construye ahora):
- Auto-pricing / armar Cotizaciones con precio.
- Que el bot inicie conversaciones nuevas (mensajes salientes sin que el cliente escriba primero) — es una función aparte, ya anotada en `CRM-PROGRESO.md` como pendiente separado.
- Multi-idioma (todo en español).
- Ambiente de pruebas separado — se verifica con WhatsApp real, mismo criterio ya usado en la Fase 5a.

## 2. Arquitectura

### 2.1 Estado de la conversación

Sin tabla nueva — 2 columnas nuevas en `whatsapp_conversaciones` (que ya tiene la columna
`modo` con el CHECK `'humano' | 'agente_ia'` desde su creación original, pensada para este
momento):

```sql
ALTER TABLE whatsapp_conversaciones
  ADD COLUMN bot_datos_recopilados JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN bot_fallos_consecutivos INT NOT NULL DEFAULT 0;
```

- `bot_datos_recopilados` — los campos del evento que el bot ya obtuvo (tipo_evento,
  fecha_evento, lugar_evento, num_invitados, servicios, etc. — mismo shape que
  `cotizacionSchema` de `POST /api/cotizaciones`, sin `consentimiento_aceptado` hasta que
  se confirme aparte).
- `bot_fallos_consecutivos` — se resetea a 0 en cada turno exitoso; se incrementa en cada
  fallo (ver sección 3); al llegar a 2 se fuerza escalamiento.

### 2.2 Herramientas que el modelo puede usar (tool calling)

En cada turno, el modelo recibe: el historial reciente de la conversación, los datos ya
recopilados, la lista de FAQs, y 4 herramientas:

```typescript
guardar_campo(nombre: string, valor: string)
responder_faq()  // el texto de respuesta va en el contenido normal del mensaje del modelo
confirmar_consentimiento(acepta: boolean)
escalar(motivo: string)
crear_solicitud()
```

Cada llamada a herramienta se valida con Zod contra el schema esperado **antes** de ejecutar
nada — igual que ya exige `CLAUDE.md` para todas las rutas de API del proyecto. Si el modelo
manda un argumento mal formado (ej. una fecha que no parsea), la herramienta se rechaza, no se
guarda nada, y cuenta como un fallo (sección 3).

`crear_solicitud()` solo tiene efecto si, en el servidor (no confiando en que el modelo lo pidió
en el momento correcto):
- Todos los campos obligatorios de `cotizacionSchema` están presentes en `bot_datos_recopilados`.
- `confirmar_consentimiento(true)` ya se registró en esta conversación.

Si el modelo la llama sin cumplir ambas condiciones, se ignora silenciosamente (no cuenta como
fallo — es al modelo "apurándose", no un error real) y la conversación sigue.

### 2.3 Flujo por mensaje entrante

```
Mensaje entrante (webhook ya existente)
  │
  ├─ ¿modo = 'humano'? → no pasa por el bot, sigue el flujo actual de la Fase 5a.
  │
  └─ ¿modo = 'agente_ia'?
       │
       ├─ 1. ¿Coincide con una palabra clave de escalamiento? (ver 2.4)
       │      → si sí: modo='humano', notifica al equipo, responde con mensaje fijo
       │        de disculpa/derivación. FIN, no se llama al modelo.
       │
       ├─ 2. ¿Es audio? → transcribir a texto (nuevo servicio gratuito) → seguir como texto.
       │    ¿Es imagen/video? → describir con modelo de visión (nuevo servicio gratuito,
       │      para video se usa el primer fotograma) → seguir como texto descriptivo.
       │      Si la transcripción/descripción falla → cuenta como 1 fallo (sección 3).
       │
       ├─ 3. Se llama al modelo de texto (NVIDIA NIM) con el mensaje + contexto + herramientas.
       │
       ├─ 4. Se valida y ejecuta cualquier tool call (Zod, sección 2.2).
       │
       └─ 5. Se envía la respuesta del bot al cliente por WhatsApp (texto libre, dentro de
              la ventana de 24h — siempre aplica porque el cliente acaba de escribir).
```

### 2.4 Escalamiento por palabra clave (determinístico, sin IA)

Lista de disparadores configurable en `src/config/agente-escalamiento.ts` (fácil de editar
sin tocar lógica), ej.: "hablar con alguien", "humano", "ejecutivo", "persona real", "no
entiendes", "quiero hablar con". Se revisa con una expresión regular simple sobre el texto
(ya transcrito si era audio) **antes** de llamar al modelo — nunca depende de que la IA
decida bien escalar.

## 3. Manejo de errores — la red de seguridad

| Situación | Qué pasa |
|---|---|
| El modelo de texto no responde a tiempo, da error, o no tiene un tool call válido | Cuenta como 1 fallo. |
| Transcripción de audio falla | Cuenta como 1 fallo. |
| Descripción de imagen/video falla | Cuenta como 1 fallo. |
| Un tool call llega con argumentos que no pasan Zod | Se descarta esa llamada, cuenta como 1 fallo. |
| 2 fallos seguidos (de cualquier tipo, se van sumando entre sí) | `modo='humano'` automático, se resetea el contador, se notifica al equipo (mismo mecanismo de notificación en tiempo real ya usado para leads/mensajes), y se manda al cliente un mensaje fijo de disculpa ("tuvimos un problema técnico, nuestro equipo te responde en breve"). |
| Turno exitoso (el modelo respondió bien, tool calls válidos) | El contador de fallos se resetea a 0. |
| `crear_solicitud()` llamado sin datos completos o sin consentimiento | Se ignora, no cuenta como fallo, la conversación sigue. |
| Mensaje manual de un humano mientras el bot está activo | `modo='humano'` automático (punto 5 de la sección 1). |

**A quién se notifica al escalar:** si la conversación ya tiene `asignado_a`, se notifica a esa
persona (además del resto con permiso `whatsapp`, vía el mismo mecanismo de notificación en
tiempo real ya existente). Si no tiene asignado, queda "Sin asignar" igual que un lead nuevo —
no se auto-asigna a nadie, un humano la toma manualmente.

## 4. Piezas nuevas a construir

- `src/lib/whatsapp/agente/escalamiento.ts` — lista de palabras clave + función de chequeo.
- `src/lib/whatsapp/agente/herramientas.ts` — schemas Zod de cada tool call + funciones que
  las ejecutan contra la base de datos.
- `src/lib/whatsapp/agente/promptSistema.ts` — arma el system prompt (instrucciones, campos
  pendientes, FAQs) que se manda al modelo en cada turno.
- `src/config/agente-faqs.ts` — contenido de las preguntas frecuentes (el cliente entrega el
  contenido real antes de implementar).
- `src/lib/whatsapp/agente/transcribirAudio.ts` — wrapper del servicio de transcripción.
- `src/lib/whatsapp/agente/describirImagen.ts` — wrapper del modelo de visión (maneja imagen
  y el primer fotograma de video).
- `src/lib/whatsapp/agente/responder.ts` — orquestador: junta todo lo anterior, decide y
  ejecuta el turno completo.
- `src/lib/whatsapp/enviarTextoLibre.ts` — se extrae la lógica de envío de texto libre que
  hoy vive solo dentro de la ruta de envío manual del inbox, para que el bot la reuse sin
  duplicar código (mismo patrón ya usado con `enviarPlantillaWhatsapp`).
- Cambios en `src/app/api/webhooks/whatsapp/route.ts` — después de guardar el mensaje
  entrante, si `modo='agente_ia'`, invocar el orquestador del bot.
- Cambios en la ruta de envío manual del inbox — al mandar un mensaje humano, forzar
  `modo='humano'` en esa conversación.
- UI en `/admin/whatsapp/[id]`: interruptor "Bot activo / Tomaste el control" (PATCH a la
  conversación, mismo permiso `whatsapp` que ya existe) + botón "Editar" en cada mensaje
  del bot ya enviado (corrige solo el registro guardado, no reenvía nada).
- Notificación de escalamiento: se reusa el mecanismo de `actividades` + notificador en
  tiempo real ya existente (mismo patrón que leads/contratos/etc.).

## 5. Proveedor de IA — notas de implementación

- **Texto + tool calling:** NVIDIA NIM, modelo de la familia Nemotron con soporte de tool
  calling (confirmar el ID exacto del modelo disponible en la capa gratuita al momento de
  implementar — el catálogo de NIM cambia).
- **Visión (imagen/video):** un modelo de visión disponible en NVIDIA NIM en capa gratuita
  (a confirmar en implementación; si NIM no cubre esto de forma confiable, evaluar un
  proveedor alternativo gratuito para esta única función, manteniendo el mismo wrapper
  intercambiable).
- **Transcripción de audio:** un servicio gratuito de speech-to-text (a confirmar en
  implementación — ej. Groq ofrece Whisper gratis con buen límite; NVIDIA NIM también
  tiene modelos de ASR en su catálogo).
- Cada capacidad (texto, visión, audio) vive detrás de su propio wrapper pequeño — si un
  proveedor falla o cambia sus condiciones, se reemplaza sin tocar el resto del sistema.

## 6. Riesgos conocidos (aceptados explícitamente por el cliente)

1. **Términos de NVIDIA NIM gratuito son de evaluación, no un SLA de producción** — si el
   servicio cambia sus condiciones o límites, puede requerir migrar a un plan pagado o a
   otro proveedor. La arquitectura ya lo contempla (proveedor intercambiable).
2. **3 proveedores gratuitos en cadena** (texto, visión, audio) — cada uno con sus propios
   límites de uso; más piezas moviéndose que un sistema con un solo proveedor. Mitigado con
   la red de seguridad de fallos (sección 3): ningún fallo dejará al cliente sin respuesta,
   como máximo escala a humano.
3. **Modelo gratuito con tool calling potencialmente poco confiable** — mitigado con
   validación Zod estricta antes de ejecutar cualquier acción, y el contador de fallos.

## 7. Verificación (sin suite de tests automatizados en el proyecto)

Mismo criterio ya usado en la Fase 5a: verificación manual con WhatsApp real antes de dar
por completa la fase.

- Conversación de prueba completa: cliente pregunta algo (FAQ) → el bot responde bien.
- Conversación de prueba de recopilación: el bot pide los datos de un evento uno a uno (o
  en el orden que el cliente los mencione), llega a tener todos, pide consentimiento,
  cliente responde SI, se crea la Solicitud — confirmar en la base de datos y en el panel.
- Forzar escalamiento por palabra clave ("quiero hablar con alguien") → confirmar que pasa
  a humano y llega la notificación.
- Mandar un audio y una foto de prueba → confirmar que el bot los entiende.
- Simular 2 fallos seguidos (ej. desconectando temporalmente la clave de API) → confirmar
  que escala a humano con el mensaje de disculpa, sin dejar al cliente sin respuesta.
- Un humano manda un mensaje manual con el bot activo → confirmar que el bot se apaga solo.
- Editar un mensaje del bot ya enviado desde el panel → confirmar que el historial se
  actualiza sin reenviar nada al cliente.
