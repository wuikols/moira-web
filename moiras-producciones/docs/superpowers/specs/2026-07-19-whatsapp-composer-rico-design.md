# WhatsApp: composer rico (emojis, archivos, ubicación, contacto)

Fecha: 2026-07-19

## Contexto

El composer del hilo de WhatsApp (`WhatsappHilo.tsx`) hoy solo manda texto
libre o una plantilla aprobada. El usuario pidió acercarlo a lo que ofrece
WhatsApp de verdad. Se descartaron explícitamente **encuestas y eventos**:
confirmado contra la documentación de Meta que no existen como tipo de
mensaje que un negocio pueda enviar vía Cloud API (son features de chat
entre personas). Lo que sí soporta la Cloud API y entra en este spec:
emojis, imagen, documento, audio, video, ubicación, y tarjeta de contacto
(vCard). Se descubrió además que el chat tampoco muestra la media que
manda el CLIENTE (solo `[imagen]` de placeholder) — entra también en este
spec mostrar media en ambas direcciones, ya que se toca el mismo componente.

Límites reales de Meta (confirmados en la documentación, no asumidos):
imagen 5MB (JPEG/PNG), documento 100MB (TXT/XLS/XLSX/DOC/DOCX/PPT/PPTX/PDF),
audio 16MB (AAC/AMR/MP3/M4A/OGG-OPUS), video 16MB (3GP/MP4, H.264+AAC).

## 1. Selector de emojis

- Nueva dependencia: `emoji-picker-react` (no había ninguna libería de
  emojis instalada — confirmado, no hay rung más barato en la escalera).
- Botón junto al `Textarea` del composer que abre un popover con el picker;
  al elegir un emoji se inserta en la posición del cursor (no al final),
  usando `selectionStart`/`selectionEnd` del textarea.

## 2. Envío de archivos (imagen/documento/audio/video)

- Nuevo endpoint `POST /api/admin/whatsapp/conversaciones/[id]/media`
  (multipart/form-data: `file`, `tipo` ∈ `imagen|documento|audio|video`,
  `caption?`).
- Mismo chequeo de ventana de 24h que ya existe en
  `mensajes/route.ts` (`dentroDeVentana`) — se reutiliza la misma regla,
  no una nueva.
- Valida tamaño y MIME contra los límites reales de Meta por tipo antes de
  subir nada — 400 con mensaje claro si no cumple.
- Sube el archivo a la Graph API (`POST /{phone_number_id}/media`,
  multipart con `file` + `messaging_product=whatsapp`) → obtiene `media id`.
- Manda el mensaje (`POST /{phone_number_id}/messages` con
  `type: image|document|audio|video` y `{ id: mediaId, caption }`).
- Sube una copia al bucket privado `whatsapp-media` (ya existe, mismo que
  usa el webhook para lo entrante) para poder mostrarlo después en el chat.
- Inserta en `whatsapp_mensajes`: `direccion: "saliente"`, `tipo`,
  `contenido: caption ?? null`, `media_path`, `media_mime_type`,
  `estado_entrega: "enviado"`, `enviado_por`.
- UI: botón "adjuntar" (ícono de clip) junto al composer, con un menú chico
  (imagen / documento / audio / video) que abre el `<input type="file">`
  correspondiente (`accept` filtrado por tipo) y sube al elegir un archivo.
  Muestra un preview chico antes de confirmar el envío (nombre + tamaño, o
  thumbnail si es imagen) con botón de cancelar.

## 3. Mostrar media en el chat (ambas direcciones)

- El bucket `whatsapp-media` es **privado** (confirmado en la base) —
  para mostrar cualquier imagen/audio/documento hace falta una URL firmada,
  no una pública directa.
- En `[id]/page.tsx`, después de cargar `mensajes`, para cada mensaje con
  `media_path` se genera una `createSignedUrl` (1h de validez) usando
  `createAdminClient()` (el mismo cliente de service role que ya usa el
  webhook para todo lo de Storage) — se agrega como `mediaUrl` a cada
  mensaje antes de pasarlo a `WhatsappHilo`.
- `WhatsappHilo` renderiza según `tipo` en vez del placeholder de texto
  actual:
  - `imagen`: `next/image` con `fill` dentro de un contenedor de tamaño
    fijo (cumple la regla del proyecto de nunca usar `<img>`). El dominio
    `*.supabase.co` ya está en `remotePatterns` de `next.config.ts` — no
    hace falta tocarlo.
  - `documento`: link de descarga (`target="_blank"`) con ícono + nombre
    de archivo.
  - `audio`: `<audio controls src={mediaUrl} />` nativo del navegador —
    no hace falta un reproductor custom.
  - `video`: `<video controls src={mediaUrl} className="max-w-xs rounded-lg" />`
    nativo — la regla de `next/image` es solo para imágenes.
  - Si no hay `mediaUrl` (falló la firma, o es un mensaje viejo sin
    `media_path`), se mantiene el placeholder `[tipo]` actual como
    respaldo — nunca revienta el render.

## 4. Ubicación

- Se extiende `GoogleAddressAutocomplete.tsx` con un prop opcional
  `onPlaceSelected?: (place: { direccion: string; lat: number; lng: number }) => void`.
  Cuando se pasa, se piden también los `fields: ["formatted_address", "geometry"]`
  a la API de Places (hoy solo pide `formatted_address`) para poder leer
  `place.geometry.location.lat()/lng()`. El comportamiento actual (los
  formularios que ya lo usan, que no pasan este prop) no cambia en nada.
- Nuevo componente chico `WhatsappUbicacion.tsx`: botón con ícono de pin
  que abre un popover con el autocompletado de dirección + botón "Enviar".
- Al confirmar, se manda vía el endpoint JSON existente
  `mensajes/route.ts` (se extiende su `mensajeSchema`, ver sección 6) con
  `type: "location"` a la Graph API:
  `{ latitude, longitude, name: direccion }`. **Nota de implementación:**
  este es el schema estable y documentado hace años de la API de
  WhatsApp — igual, verificar contra
  `https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages`
  al implementar, ya que la búsqueda automática de este spec no devolvió
  el detalle completo del objeto (a diferencia de `typing_indicator` y
  `media`, que sí se confirmaron 100%).

## 5. Contacto (vCard fijo de la empresa)

- Botón "Enviar contacto de Moiras Producciones" en el mismo menú que
  ubicación.
- Usa `getDatosEmpresa()` (`src/lib/config-sitio.ts`, ya existe) para
  `nombreComercial`, `telefono`, `email`.
- Arma el objeto `contacts` de Meta:
  ```json
  {
    "name": { "formatted_name": "<nombreComercial>" },
    "phones": [{ "phone": "<telefono>", "type": "WORK" }],
    "emails": [{ "email": "<email>", "type": "WORK" }]
  }
  ```
  (`phones`/`emails` se omiten si `getDatosEmpresa()` no los tiene cargados
  — no son obligatorios en el schema de Meta, solo `formatted_name` lo es).
- Se manda por el mismo endpoint extendido (`type: "contacto"` en el
  request), y se guarda en `whatsapp_mensajes` con
  `contenido: "Contacto: " + nombreComercial`.

## 6. Extensión del endpoint de mensajes existente

`mensajeSchema` en `mensajes/route.ts` pasa de un `z.union` de 2 a 4
variantes:

```typescript
const mensajeSchema = z.union([
  z.object({ contenido: z.string().trim().min(1) }),
  z.object({ plantilla_id: z.string().uuid(), variables: z.array(z.string()).optional() }),
  z.object({ ubicacion: z.object({ direccion: z.string().min(1), lat: z.number(), lng: z.number() }) }),
  z.object({ contacto: z.literal(true) }),
]);
```

Cada variante nueva arma su propio body de Graph API y su propio
`tipo`/`contenido` para el insert — mismo patrón que ya usan `contenido` y
`plantilla_id` en el archivo actual, solo se agregan dos ramas al mismo
`if/else`.

## Fuera de alcance (confirmado)

- Encuestas y eventos — no existen para negocios en la Cloud API.
- Reacciones y stickers — no se pidieron, no hay caso de uso identificado
  todavía (se pueden agregar después si hace falta, mismo patrón).
- Elegir contacto de la lista de clientes/proveedores para el vCard — se
  decidió solo el contacto fijo de la empresa por ahora.

## Testing

No hay framework de tests en el repo. Verificación manual con un mensaje
real de WhatsApp por cada tipo nuevo (imagen, documento, audio, video,
ubicación, contacto) — igual que el resto del módulo hasta ahora.
