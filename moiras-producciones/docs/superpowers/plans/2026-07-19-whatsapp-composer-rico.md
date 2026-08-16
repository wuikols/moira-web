# WhatsApp: composer rico (emojis, archivos, ubicación, contacto) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El composer de `WhatsappHilo` pasa a soportar emojis, envío de
imagen/documento/audio/video, ubicación y tarjeta de contacto — y el chat
muestra la media real (no solo `[tipo]`) en ambas direcciones.

**Architecture:** Se extiende el endpoint JSON existente
(`mensajes/route.ts`) para las variantes sin archivo (ubicación, contacto);
se crea un endpoint nuevo (`media/route.ts`) solo para las que sí suben un
archivo, siguiendo el mismo patrón de auth/ventana-24h/insert que ya usa
`mensajes/route.ts`. La visualización de media reusa el bucket privado
`whatsapp-media` ya existente, generando URLs firmadas en el Server
Component antes de pasarle los mensajes a `WhatsappHilo`.

**Tech Stack:** `emoji-picker-react` (nueva dependencia), WhatsApp Cloud API
(`/media`, `/messages` con `type: image|document|audio|video|location|contacts`),
Google Places Autocomplete (ya integrado, se extiende), Supabase Storage
signed URLs.

## Global Constraints

- Server Components por defecto; `"use client"` solo donde haga falta.
- `next/image` obligatorio para imágenes — nunca `<img>` (regla del proyecto).
- Validación con Zod en las rutas de API — nunca confiar en el cliente.
- `npx tsc --noEmit` sin errores al final de cada tarea; `npx eslint` sobre
  los archivos tocados.
- No hay framework de tests — verificación manual con WhatsApp real.
- Límites de Meta a respetar en el endpoint de media (validar ANTES de
  subir, no dejar que el rechazo lo detecte Meta): imagen 5MB
  (JPEG/PNG), documento 100MB (TXT/XLS/XLSX/DOC/DOCX/PPT/PPTX/PDF), audio
  16MB (AAC/AMR/MP3/M4A/OGG), video 16MB (3GP/MP4).

---

## Task 1: Selector de emojis en el composer

**Files:**
- Modify: `src/components/admin/WhatsappHilo.tsx`
- Modify: `package.json` (vía `pnpm add`)

**Interfaces:**
- Ninguna nueva expuesta a otras tareas — es autocontenido dentro del
  composer.

- [ ] **Step 1: Instalar la dependencia**

```bash
pnpm add emoji-picker-react
```

- [ ] **Step 2: Agregar el botón + popover de emojis**

En `WhatsappHilo.tsx`, agregar los imports:

```typescript
import EmojiPicker, { type EmojiClickData } from "emoji-picker-react";
import { Smile } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
```

Agregar un ref para el textarea (junto a los demás `useState`/`useRef` del
componente):

```typescript
  const textareaRef = useRef<HTMLTextAreaElement>(null);
```

Agregar el handler de selección de emoji (junto a las demás funciones
`handle*` del componente):

```typescript
  function handleEmojiClick(data: EmojiClickData) {
    const textarea = textareaRef.current;
    if (!textarea) {
      setTexto((t) => t + data.emoji);
      return;
    }
    const inicio = textarea.selectionStart ?? texto.length;
    const fin = textarea.selectionEnd ?? texto.length;
    setTexto(texto.slice(0, inicio) + data.emoji + texto.slice(fin));
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(inicio + data.emoji.length, inicio + data.emoji.length);
    });
  }
```

En el JSX, donde está el `<Textarea>` del composer (dentro del bloque
`{dentroDeVentana ? (...)`), agregarle el ref y envolver el área de
botones con el selector:

```typescript
            <Textarea
              ref={textareaRef}
              rows={2}
              placeholder="Escribe un mensaje..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleEnviar();
                }
              }}
            />
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none">
                  <Smile className="h-4 w-4" />
                </PopoverTrigger>
                <PopoverContent className="p-0 w-auto border-none">
                  <EmojiPicker onEmojiClick={handleEmojiClick} />
                </PopoverContent>
              </Popover>
              <Button onClick={handleEnviar} disabled={enviando} className="w-fit">
                {enviando ? "Enviando..." : "Enviar"}
              </Button>
            </div>
```

(Esto reemplaza el `<Button onClick={handleEnviar} ...>` suelto que existe
hoy justo después del `<Textarea>` — queda dentro del nuevo `<div>` con el
selector de emojis al lado.)

- [ ] **Step 3: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint src/components/admin/WhatsappHilo.tsx`
Expected: sin salida.

- [ ] **Step 4: Verificación manual**

`pnpm dev`, entrar a una conversación, click en el ícono de emoji, elegir
uno — se inserta en el textarea en la posición del cursor.

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-lock.yaml src/components/admin/WhatsappHilo.tsx
git commit -m "feat: agregar selector de emojis al composer de WhatsApp"
```

---

## Task 2: Extender el autocompletado de direcciones con lat/lng

**Files:**
- Modify: `src/components/GoogleAddressAutocomplete.tsx`

**Interfaces:**
- Produces: prop opcional `onPlaceSelected?: (place: { direccion: string; lat: number; lng: number }) => void`
  — usado por Task 4. Sin este prop, el componente se comporta exactamente
  igual que hoy (los formularios existentes no cambian).

- [ ] **Step 1: Agregar el prop y pedir el campo `geometry`**

Cambiar la interfaz de props:

```typescript
interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Si se pasa, además de actualizar el texto entrega lat/lng del lugar
   *  elegido — usado para mandar ubicaciones por WhatsApp. */
  onPlaceSelected?: (place: { direccion: string; lat: number; lng: number }) => void;
}
```

Cambiar la firma del componente para recibir el prop nuevo:

```typescript
export default function GoogleAddressAutocomplete({
  id,
  value,
  onChange,
  placeholder,
  onPlaceSelected,
}: Props) {
```

Guardar una ref al callback (mismo patrón que ya usa `onChangeRef` en este
archivo, para no reiniciar el efecto de Google Maps cada vez que el padre
pasa una función nueva):

```typescript
  const onPlaceSelectedRef = useRef(onPlaceSelected);
  useEffect(() => {
    onPlaceSelectedRef.current = onPlaceSelected;
  });
```

Cambiar los `fields` pedidos a Places y el listener `place_changed` para
también entregar lat/lng cuando corresponda:

```typescript
        const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
          fields: ["formatted_address", "geometry"],
          componentRestrictions: { country: "cl" },
        });

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place?.formatted_address) {
            onChangeRef.current(place.formatted_address.toUpperCase());
          }
          const lat = place?.geometry?.location?.lat();
          const lng = place?.geometry?.location?.lng();
          if (place?.formatted_address && lat !== undefined && lng !== undefined) {
            onPlaceSelectedRef.current?.({ direccion: place.formatted_address, lat, lng });
          }
        });
```

- [ ] **Step 2: Actualizar la declaración global de tipos de `window.google`**

Al final del archivo, el bloque `declare global` necesita el campo
`geometry` en el tipo de retorno de `getPlace()`:

```typescript
declare global {
  interface Window {
    google?: {
      maps: {
        places: {
          Autocomplete: new (
            input: HTMLInputElement,
            options?: { fields?: string[]; componentRestrictions?: { country: string } }
          ) => {
            addListener: (event: "place_changed", handler: () => void) => void;
            getPlace: () => {
              formatted_address?: string;
              geometry?: { location?: { lat: () => number; lng: () => number } };
            };
          };
        };
      };
    };
  }
}
```

- [ ] **Step 3: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint src/components/GoogleAddressAutocomplete.tsx`
Expected: sin salida.

- [ ] **Step 4: Verificación manual**

Entrar al formulario de firma del Contrato (que ya usa este componente sin
el prop nuevo) y confirmar que el autocompletado de dirección se sigue
comportando exactamente igual que antes.

- [ ] **Step 5: Commit**

```bash
git add src/components/GoogleAddressAutocomplete.tsx
git commit -m "feat: agregar lat/lng opcional al autocompletado de direcciones"
```

---

## Task 3: Extender el endpoint de mensajes para ubicación y contacto

**Files:**
- Modify: `src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`

**Interfaces:**
- Consumes: `getDatosEmpresa()` de `src/lib/config-sitio.ts` (ya existe).
- Produces: el endpoint ahora acepta 4 formas de body — usado por Task 4.

- [ ] **Step 1: Ampliar el schema de Zod**

Cambiar:

```typescript
const mensajeSchema = z.union([
  z.object({ contenido: z.string().trim().min(1) }),
  z.object({ plantilla_id: z.string().uuid(), variables: z.array(z.string()).optional() }),
]);
```

a:

```typescript
const mensajeSchema = z.union([
  z.object({ contenido: z.string().trim().min(1) }),
  z.object({ plantilla_id: z.string().uuid(), variables: z.array(z.string()).optional() }),
  z.object({ ubicacion: z.object({ direccion: z.string().min(1), lat: z.number(), lng: z.number() }) }),
  z.object({ contacto: z.literal(true) }),
]);
```

- [ ] **Step 2: Agregar el import de `getDatosEmpresa`**

```typescript
import { getDatosEmpresa } from "@/lib/config-sitio";
```

- [ ] **Step 3: Agregar las dos ramas nuevas al `if/else` de envío**

El bloque actual es `if ("contenido" in parsed.data) { ... } else { ... }`
(texto vs. plantilla). Cambiar la estructura a una cadena de `if/else if`
agregando las dos ramas nuevas, manteniendo intactas las dos existentes:

```typescript
  let waMessageId: string | undefined;
  let contenidoParaGuardar: string;
  let tipoParaGuardar: "texto" | "plantilla" | "ubicacion" | "contacto";

  if ("contenido" in parsed.data) {
    if (!dentroDeVentana) {
      return NextResponse.json(
        { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
        { status: 400 }
      );
    }

    const resultadoEnvio = await enviarTextoLibre(conversacion.telefono_cliente, parsed.data.contenido);
    if (!resultadoEnvio.ok) {
      console.error("Error de la API de WhatsApp:", resultadoEnvio.error);
      return NextResponse.json({ error: resultadoEnvio.error }, { status: 502 });
    }
    waMessageId = resultadoEnvio.waMessageId;
    contenidoParaGuardar = parsed.data.contenido;
    tipoParaGuardar = "texto";
  } else if ("plantilla_id" in parsed.data) {
    const { data: plantilla, error: plantillaError } = await admin
      .from("whatsapp_plantillas")
      .select("nombre, idioma, cuerpo")
      .eq("id", parsed.data.plantilla_id)
      .single();

    if (plantillaError || !plantilla) {
      return NextResponse.json({ error: "Plantilla no encontrada" }, { status: 404 });
    }

    const resultado = await enviarPlantillaWhatsapp(
      conversacion.telefono_cliente,
      plantilla.nombre,
      plantilla.idioma,
      parsed.data.variables ?? []
    );

    if (!resultado.ok) {
      console.error("Error de la API de WhatsApp:", resultado.error);
      return NextResponse.json({ error: resultado.error }, { status: 502 });
    }

    waMessageId = resultado.waMessageId;
    contenidoParaGuardar = plantilla.cuerpo;
    tipoParaGuardar = "plantilla";
  } else if ("ubicacion" in parsed.data) {
    if (!dentroDeVentana) {
      return NextResponse.json(
        { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
        { status: 400 }
      );
    }

    const { direccion, lat, lng } = parsed.data.ubicacion;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId) {
      return NextResponse.json({ error: "Faltan credenciales de WhatsApp" }, { status: 500 });
    }

    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: conversacion.telefono_cliente,
        type: "location",
        location: { latitude: lat, longitude: lng, name: direccion },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("Error de la API de WhatsApp:", data?.error?.message);
      return NextResponse.json({ error: data?.error?.message ?? "No se pudo enviar la ubicación" }, { status: 502 });
    }

    waMessageId = data?.messages?.[0]?.id;
    contenidoParaGuardar = direccion;
    tipoParaGuardar = "ubicacion";
  } else {
    if (!dentroDeVentana) {
      return NextResponse.json(
        { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
        { status: 400 }
      );
    }

    const datosEmpresa = await getDatosEmpresa();
    if (!datosEmpresa) {
      return NextResponse.json({ error: "Faltan datos de la empresa configurados" }, { status: 500 });
    }

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId) {
      return NextResponse.json({ error: "Faltan credenciales de WhatsApp" }, { status: 500 });
    }

    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: conversacion.telefono_cliente,
        type: "contacts",
        contacts: [
          {
            name: { formatted_name: datosEmpresa.nombreComercial },
            ...(datosEmpresa.telefono ? { phones: [{ phone: datosEmpresa.telefono, type: "WORK" }] } : {}),
            ...(datosEmpresa.email ? { emails: [{ email: datosEmpresa.email, type: "WORK" }] } : {}),
          },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error("Error de la API de WhatsApp:", data?.error?.message);
      return NextResponse.json({ error: data?.error?.message ?? "No se pudo enviar el contacto" }, { status: 502 });
    }

    waMessageId = data?.messages?.[0]?.id;
    contenidoParaGuardar = `Contacto: ${datosEmpresa.nombreComercial}`;
    tipoParaGuardar = "contacto";
  }
```

Nota: las ramas de ubicación y contacto llaman a la Graph API directo (con
`fetch`) en vez de crear un helper en `src/lib/whatsapp/`, siguiendo el
mismo nivel de abstracción que ya tiene este archivo para `contenido`
(usa `enviarTextoLibre`) y `plantilla_id` (usa `enviarPlantillaWhatsapp`)
— si en el futuro se reusan en otro lado, ahí sí vale la pena extraerlos.

- [ ] **Step 4: Migrar el CHECK de `whatsapp_mensajes.tipo` para incluir `'contacto'`**

Ya verificado contra la base real: el CHECK actual es
`CHECK ((tipo = ANY (ARRAY['texto', 'imagen', 'documento', 'audio', 'video', 'ubicacion', 'plantilla', 'otro'])))`
— incluye `'ubicacion'` pero no `'contacto'`. Aplicar esta migración (vía
`apply_migration` del MCP de Supabase, nombre `agregar_tipo_contacto_whatsapp`):

```sql
alter table whatsapp_mensajes drop constraint whatsapp_mensajes_tipo_check;
alter table whatsapp_mensajes add constraint whatsapp_mensajes_tipo_check
  check (tipo = any (array['texto', 'imagen', 'documento', 'audio', 'video', 'ubicacion', 'plantilla', 'otro', 'contacto']));
```

Y agregar `"contacto"` al union type `WhatsappTipoMensaje` en
`src/types/index.ts`:

```typescript
export type WhatsappTipoMensaje =
  | "texto"
  | "imagen"
  | "documento"
  | "audio"
  | "video"
  | "ubicacion"
  | "plantilla"
  | "otro"
  | "contacto";
```

- [ ] **Step 5: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint "src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts"`
Expected: sin salida.

- [ ] **Step 6: Commit**

```bash
git add "src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts"
git commit -m "feat: soportar envio de ubicacion y contacto en el endpoint de mensajes"
```

---

## Task 4: UI de ubicación y contacto en el composer

**Files:**
- Create: `src/components/admin/WhatsappUbicacion.tsx`
- Modify: `src/components/admin/WhatsappHilo.tsx`

**Interfaces:**
- Consumes: `GoogleAddressAutocomplete` con `onPlaceSelected` (Task 2),
  endpoint extendido de Task 3.

- [ ] **Step 1: Crear el popover de ubicación**

```typescript
"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import GoogleAddressAutocomplete from "@/components/GoogleAddressAutocomplete";

export default function WhatsappUbicacion({
  onEnviar,
  enviando,
}: {
  onEnviar: (place: { direccion: string; lat: number; lng: number }) => void;
  enviando: boolean;
}) {
  const [direccion, setDireccion] = useState("");
  const [lugar, setLugar] = useState<{ direccion: string; lat: number; lng: number } | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none">
        <MapPin className="h-4 w-4" />
      </PopoverTrigger>
      <PopoverContent className="w-72 flex flex-col gap-2">
        <GoogleAddressAutocomplete
          value={direccion}
          onChange={setDireccion}
          placeholder="Buscar dirección..."
          onPlaceSelected={setLugar}
        />
        <Button
          type="button"
          size="sm"
          disabled={!lugar || enviando}
          onClick={() => {
            if (!lugar) return;
            onEnviar(lugar);
            setOpen(false);
            setDireccion("");
            setLugar(null);
          }}
        >
          Enviar ubicación
        </Button>
      </PopoverContent>
    </Popover>
  );
}
```

- [ ] **Step 2: Wire en `WhatsappHilo.tsx`**

Agregar el import:

```typescript
import WhatsappUbicacion from "@/components/admin/WhatsappUbicacion";
```

Agregar dos funciones junto a `handleEnviar` (mismo patrón de fetch +
manejo de error que ya usa esa función):

```typescript
  async function handleEnviarUbicacion(place: { direccion: string; lat: number; lng: number }) {
    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ubicacion: place }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar la ubicación");
      sileo.success({ title: "Ubicación enviada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }

  async function handleEnviarContacto() {
    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacto: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el contacto");
      sileo.success({ title: "Contacto enviado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }
```

En el JSX, agregar los botones al mismo `<div className="flex items-center gap-2">`
que armó Task 1 (junto al selector de emojis), solo dentro del bloque
`{dentroDeVentana ? (...)` (ubicación y contacto, igual que texto, están
sujetos a la ventana de 24h):

```typescript
              <WhatsappUbicacion onEnviar={handleEnviarUbicacion} enviando={enviando} />
              <Button type="button" size="icon" variant="outline" onClick={handleEnviarContacto} disabled={enviando}>
                <Contact className="h-4 w-4" />
              </Button>
```

Agregar el import de `Contact` a la línea de `lucide-react` que ya
importa `Smile`.

- [ ] **Step 3: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint src/components/admin/WhatsappUbicacion.tsx src/components/admin/WhatsappHilo.tsx`
Expected: sin salida.

- [ ] **Step 4: Verificación manual**

Mandar una ubicación real y el contacto de la empresa desde una
conversación dentro de la ventana de 24h — confirmar que llegan al
teléfono del cliente.

- [ ] **Step 5: Commit**

```bash
git add src/components/admin/WhatsappUbicacion.tsx src/components/admin/WhatsappHilo.tsx
git commit -m "feat: agregar envio de ubicacion y contacto al composer de WhatsApp"
```

---

## Task 5: Endpoint de subida de media

**Files:**
- Create: `src/app/api/admin/whatsapp/conversaciones/[id]/media/route.ts`

**Interfaces:**
- Consumes: `requirePermission` (`@/lib/crm/auth`), mismo patrón de
  ventana-24h que `mensajes/route.ts`.
- Produces: `POST` que acepta `multipart/form-data` con `file`, `tipo`
  (`imagen|documento|audio|video`), `caption?` — usado por Task 6.

- [ ] **Step 1: Crear el endpoint**

```typescript
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const VENTANA_HORAS = 24;
const GRAPH_API_VERSION = "v21.0";

const LIMITES: Record<string, { maxBytes: number; mimes: string[] }> = {
  imagen: { maxBytes: 5 * 1024 * 1024, mimes: ["image/jpeg", "image/png"] },
  documento: {
    maxBytes: 100 * 1024 * 1024,
    mimes: [
      "text/plain",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/pdf",
    ],
  },
  audio: { maxBytes: 16 * 1024 * 1024, mimes: ["audio/aac", "audio/amr", "audio/mpeg", "audio/mp4", "audio/ogg"] },
  video: { maxBytes: 16 * 1024 * 1024, mimes: ["video/3gpp", "video/mp4"] },
};

const TIPO_A_GRAPH: Record<string, string> = {
  imagen: "image",
  documento: "document",
  audio: "audio",
  video: "video",
};

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para enviar mensajes de WhatsApp" },
      { status: permiso.status }
    );
  }

  const form = await request.formData();
  const file = form.get("file");
  const tipo = form.get("tipo");
  const caption = form.get("caption");

  if (!(file instanceof File) || typeof tipo !== "string" || !LIMITES[tipo]) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const limite = LIMITES[tipo];
  if (file.size > limite.maxBytes) {
    return NextResponse.json(
      { error: `El archivo supera el límite de ${Math.round(limite.maxBytes / 1024 / 1024)}MB para ${tipo}` },
      { status: 400 }
    );
  }
  if (!limite.mimes.includes(file.type)) {
    return NextResponse.json({ error: `Formato no soportado para ${tipo}: ${file.type}` }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: conversacion, error: convError } = await admin
    .from("whatsapp_conversaciones")
    .select("telefono_cliente, ultima_entrada_cliente_en")
    .eq("id", id)
    .single();

  if (convError || !conversacion) {
    return NextResponse.json({ error: "Conversación no encontrada" }, { status: 404 });
  }

  const dentroDeVentana =
    !!conversacion.ultima_entrada_cliente_en &&
    Date.now() - new Date(conversacion.ultima_entrada_cliente_en).getTime() < VENTANA_HORAS * 60 * 60 * 1000;
  if (!dentroDeVentana) {
    return NextResponse.json(
      { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
      { status: 400 }
    );
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) {
    return NextResponse.json({ error: "Faltan credenciales de WhatsApp" }, { status: 500 });
  }

  const buffer = await file.arrayBuffer();

  // 1. Subir el archivo a la Graph API para obtener un media id.
  const formSubida = new FormData();
  formSubida.append("messaging_product", "whatsapp");
  formSubida.append("file", new Blob([buffer], { type: file.type }), file.name);

  const subidaRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formSubida,
  });
  const subidaData = await subidaRes.json();
  if (!subidaRes.ok || !subidaData?.id) {
    console.error("Error subiendo media a WhatsApp:", subidaData?.error?.message);
    return NextResponse.json({ error: subidaData?.error?.message ?? "No se pudo subir el archivo" }, { status: 502 });
  }
  const mediaId = subidaData.id as string;

  // 2. Mandar el mensaje referenciando el media id.
  const tipoGraph = TIPO_A_GRAPH[tipo];
  const captionTexto = typeof caption === "string" && caption.trim() ? caption.trim() : undefined;
  const envioRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: conversacion.telefono_cliente,
      type: tipoGraph,
      [tipoGraph]: { id: mediaId, ...(captionTexto ? { caption: captionTexto } : {}) },
    }),
  });
  const envioData = await envioRes.json();
  if (!envioRes.ok) {
    console.error("Error enviando media por WhatsApp:", envioData?.error?.message);
    return NextResponse.json({ error: envioData?.error?.message ?? "No se pudo enviar el archivo" }, { status: 502 });
  }

  // 3. Guardar una copia en Storage para poder mostrarla en el chat después.
  const extension = file.name.split(".").pop() ?? "bin";
  const path = `${id}/saliente-${Date.now()}.${extension}`;
  const { error: storageError } = await admin.storage
    .from("whatsapp-media")
    .upload(path, buffer, { contentType: file.type });
  if (storageError) {
    console.error("Error guardando copia de media saliente:", storageError);
  }

  const { error: insertError } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: id,
    wa_message_id: envioData?.messages?.[0]?.id,
    direccion: "saliente",
    tipo,
    contenido: captionTexto ?? null,
    media_path: storageError ? null : path,
    media_mime_type: file.type,
    estado_entrega: "enviado",
    enviado_por: permiso.userId,
  });
  if (insertError) {
    console.error("Error guardando mensaje saliente de WhatsApp:", insertError);
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint "src/app/api/admin/whatsapp/conversaciones/[id]/media/route.ts"`
Expected: sin salida.

- [ ] **Step 3: Commit**

```bash
git add "src/app/api/admin/whatsapp/conversaciones/[id]/media/route.ts"
git commit -m "feat: endpoint de subida y envio de media saliente de WhatsApp"
```

---

## Task 6: Botón de adjuntar en el composer

**Files:**
- Modify: `src/components/admin/WhatsappHilo.tsx`

**Interfaces:**
- Consumes: endpoint de Task 5.

- [ ] **Step 1: Agregar el botón de adjuntar con menú y el input de archivo oculto**

Agregar imports:

```typescript
import { Paperclip, Image as ImageIcon, FileText, Music, Video } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

Agregar estado y ref para el input de archivo, junto a los demás
`useState`/`useRef`:

```typescript
  const [tipoAdjunto, setTipoAdjunto] = useState<"imagen" | "documento" | "audio" | "video" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
```

Agregar el handler de subida (junto a `handleEnviar`):

```typescript
  const ACCEPT_POR_TIPO: Record<string, string> = {
    imagen: "image/jpeg,image/png",
    documento: ".txt,.xls,.xlsx,.doc,.docx,.ppt,.pptx,.pdf",
    audio: "audio/aac,audio/amr,audio/mpeg,audio/mp4,audio/ogg",
    video: "video/3gpp,video/mp4",
  };

  function abrirSelectorArchivo(tipo: "imagen" | "documento" | "audio" | "video") {
    setTipoAdjunto(tipo);
    requestAnimationFrame(() => fileInputRef.current?.click());
  }

  async function handleArchivoElegido(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !tipoAdjunto) return;

    setEnviando(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("tipo", tipoAdjunto);

      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/media`, {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el archivo");
      sileo.success({ title: "Archivo enviado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
      setTipoAdjunto(null);
    }
  }
```

En el JSX, agregar el botón de adjuntar al mismo `<div className="flex items-center gap-2">`
del composer (junto a emoji/ubicación/contacto), más el `<input>` oculto:

```typescript
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={tipoAdjunto ? ACCEPT_POR_TIPO[tipoAdjunto] : undefined}
                onChange={handleArchivoElegido}
              />
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={enviando}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Paperclip className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("imagen")}>
                    <ImageIcon className="h-4 w-4 mr-2" /> Imagen
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("documento")}>
                    <FileText className="h-4 w-4 mr-2" /> Documento
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("audio")}>
                    <Music className="h-4 w-4 mr-2" /> Audio
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("video")}>
                    <Video className="h-4 w-4 mr-2" /> Video
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
```

- [ ] **Step 2: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint src/components/admin/WhatsappHilo.tsx`
Expected: sin salida.

- [ ] **Step 3: Verificación manual**

Mandar una imagen JPEG chica desde el composer — confirmar que llega al
WhatsApp real del cliente. Probar también un archivo que exceda el límite
(ej. una imagen de más de 5MB) y confirmar que se ve el error, sin llegar
a llamar a Meta.

- [ ] **Step 4: Commit**

```bash
git add src/components/admin/WhatsappHilo.tsx
git commit -m "feat: agregar boton de adjuntar archivos al composer de WhatsApp"
```

---

## Task 7: Mostrar media real en el chat (ambas direcciones)

**Files:**
- Modify: `src/app/admin/(protected)/whatsapp/[id]/page.tsx`
- Modify: `src/components/admin/WhatsappHilo.tsx`
- Modify: `src/types/index.ts`

**Interfaces:**
- Produces: `WhatsappMensaje` gana un campo opcional `mediaUrl?: string`
  (solo en memoria, no en la tabla) que `WhatsappHilo` usa para renderizar.

- [ ] **Step 1: Agregar `mediaUrl` al tipo `WhatsappMensaje`**

En `src/types/index.ts`, en la interfaz `WhatsappMensaje`, agregar:

```typescript
  /** URL firmada de Storage, generada al cargar la página — no existe en la tabla. */
  mediaUrl?: string;
```

- [ ] **Step 2: Generar las URLs firmadas en la página de detalle**

En `[id]/page.tsx`, importar `createAdminClient` además de `createClient`:

```typescript
import { createAdminClient } from "@/lib/supabase/server";
```

Después de cargar `mensajes` (justo antes del `return`), agregar:

```typescript
  const admin = createAdminClient();
  const mensajesConMedia = await Promise.all(
    ((mensajes ?? []) as WhatsappMensaje[]).map(async (m) => {
      if (!m.media_path) return m;
      const { data } = await admin.storage.from("whatsapp-media").createSignedUrl(m.media_path, 3600);
      return { ...m, mediaUrl: data?.signedUrl };
    })
  );
```

Y cambiar el prop que se le pasa a `WhatsappHilo`:

```typescript
      <WhatsappHilo
        conversacion={conversacion as WhatsappConversacion}
        mensajesIniciales={mensajesConMedia}
        plantillas={(plantillas ?? []) as WhatsappPlantilla[]}
        usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
      />
```

(El literal `(mensajes ?? []) as WhatsappMensaje[]` que estaba ahí antes
se reemplaza por `mensajesConMedia`.)

- [ ] **Step 3: Renderizar media en `WhatsappHilo.tsx`**

Reemplazar el render actual de cada mensaje:

```typescript
                  {m.contenido ?? `[${m.tipo}]`}
```

por una función que decide qué mostrar según `m.tipo` y si hay
`m.mediaUrl`:

```typescript
                  {renderContenidoMensaje(m)}
```

Agregar la función `renderContenidoMensaje` arriba del componente (fuera
de `WhatsappHilo`, junto al resto del módulo), usando `next/image` para
imágenes (regla del proyecto):

```typescript
function renderContenidoMensaje(m: WhatsappMensaje) {
  if (m.mediaUrl) {
    if (m.tipo === "imagen") {
      return (
        <div className="relative w-56 h-56 rounded-lg overflow-hidden">
          <Image src={m.mediaUrl} alt={m.contenido ?? "Imagen"} fill sizes="224px" className="object-cover" />
        </div>
      );
    }
    if (m.tipo === "audio") {
      return <audio controls src={m.mediaUrl} className="max-w-[240px]" />;
    }
    if (m.tipo === "video") {
      return <video controls src={m.mediaUrl} className="max-w-xs rounded-lg" />;
    }
    if (m.tipo === "documento") {
      return (
        <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="underline">
          {m.contenido || "Ver documento"}
        </a>
      );
    }
  }
  return m.contenido ?? `[${m.tipo}]`;
}
```

Agregar el import de `next/image`:

```typescript
import Image from "next/image";
```

- [ ] **Step 4: Type-check y lint**

Run: `npx tsc --noEmit && npx eslint "src/app/admin/(protected)/whatsapp/[id]/page.tsx" src/components/admin/WhatsappHilo.tsx`
Expected: sin salida.

- [ ] **Step 5: Verificación manual**

Entrar a una conversación que ya tenga un mensaje de imagen entrante (o
mandar una prueba desde el teléfono real al bot) y confirmar que se ve la
imagen real, no `[imagen]`. Confirmar también que un mensaje viejo de
audio/documento sin `media_path` sigue mostrando el placeholder de texto
sin romper nada.

- [ ] **Step 6: Commit**

```bash
git add "src/app/admin/(protected)/whatsapp/[id]/page.tsx" src/components/admin/WhatsappHilo.tsx src/types/index.ts
git commit -m "feat: mostrar imagenes, audio, video y documentos reales en el chat de WhatsApp"
```

---

## Self-Review Notes

- **Cobertura del spec:** emojis (Task 1), ubicación (Task 2+3+4), contacto
  (Task 3+4), archivos salientes (Task 5+6), media entrante y saliente
  visible (Task 7). Todo cubierto.
- **Fuera de alcance confirmado:** encuestas, eventos, reacciones,
  stickers, elegir contacto de la lista de clientes — ninguno tiene tarea
  acá, consistente con el spec.
- **CHECK constraint de `whatsapp_mensajes.tipo`:** verificado contra la
  base real — falta `'contacto'` (ya tiene `'ubicacion'`). Task 3, Step 4
  ya trae la migración exacta a aplicar, no es una verificación pendiente.
