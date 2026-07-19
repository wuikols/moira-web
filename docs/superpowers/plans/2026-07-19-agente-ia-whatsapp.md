# Agente de IA para WhatsApp (Fase 5b) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuando un cliente escribe por WhatsApp y la conversación está en `modo='agente_ia'`,
un agente de IA responde automáticamente: hace triaje, contesta FAQs, entiende audio/foto/video,
recopila los datos del evento y crea la Solicitud (sin precios) tras consentimiento explícito —
escalando a un humano cuando corresponde, sin dejar nunca al cliente sin respuesta.

**Architecture:** El modelo de IA (NVIDIA NIM, gratis) decide en cada turno qué "herramienta"
usar (guardar un dato, responder FAQ, confirmar consentimiento, escalar, o crear la Solicitud).
Cada llamada a herramienta se valida con Zod antes de tocar la base de datos. Un chequeo de
palabras clave (sin IA) corre siempre antes que el modelo. Un contador de fallos por conversación
fuerza el escalamiento a humano si el modelo/servicios fallan 2 veces seguidas.

**Tech Stack:** Next.js 16 App Router + TypeScript + Supabase + Vercel + Zod. IA vía NVIDIA NIM
(texto, modelo `nvidia/llama-3.1-nemotron-ultra-253b-v1`, API compatible con OpenAI) y Groq
(transcripción de audio con `whisper-large-v3-turbo`, visión con `llama-3.2-90b-vision-preview`,
ambos también compatibles con OpenAI). Extracción del primer fotograma de video con
`fluent-ffmpeg` + `@ffmpeg-installer/ffmpeg`.

## Global Constraints

- Repo sin suite de tests automatizados (`package.json` solo tiene `dev/build/start/lint`) —
  toda verificación es manual, con WhatsApp real, documentada en cada tarea y en la Tarea 15.
- Nunca lanzar excepciones sin capturar en el camino del webhook — cualquier fallo cuenta como
  "1 fallo" de la conversación, nunca debe tumbar la respuesta al cliente.
- Ninguna llamada a herramienta del modelo escribe en la base de datos sin pasar antes por Zod.
- El bot solo puede operar sobre conversaciones con `modo='agente_ia'` — nunca sobre `'humano'`.
- Server Components por defecto, `"use client"` solo donde haga falta (regla ya vigente del
  proyecto).
- Validación con Zod en toda API route nueva.
- Se necesitan del cliente antes de poder probar de punta a punta: (1) el contenido real de las
  FAQs (Tarea 3, mientras tanto se usa contenido genérico de ejemplo), (2) `NVIDIA_NIM_API_KEY`
  (Tarea 5), (3) `GROQ_API_KEY` (Tareas 7 y 8). Las Tareas 1, 2, 3, 4 y 6 no dependen de ninguno
  de los dos y se pueden construir y verificar antes.

---

### Task 1: Migración SQL + tipos TypeScript

**Files:**
- Modify: `migrations.sql` (agregar al final, mismo patrón que el resto del archivo)
- Modify: `src/types/index.ts:634-645` (interface `WhatsappConversacion`)

**Interfaces:**
- Produces: campos `bot_datos_recopilados?: Record<string, unknown>` y
  `bot_fallos_consecutivos?: number` en `WhatsappConversacion`, consumidos por las Tareas 4, 9 y 13.

- [ ] **Step 1: Agregar el SQL a `migrations.sql`**

```sql
-- Fase 5b: agente de IA para WhatsApp (docs/superpowers/plans/2026-07-19-agente-ia-whatsapp.md)
-- PENDIENTE DE APLICAR MANUALMENTE si el MCP de Supabase no tiene acceso al proyecto
-- moiras-producciones — correr en Supabase → SQL Editor si es necesario.

ALTER TABLE whatsapp_conversaciones
  ADD COLUMN IF NOT EXISTS bot_datos_recopilados JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS bot_fallos_consecutivos INT NOT NULL DEFAULT 0;
```

- [ ] **Step 2: Aplicar la migración**

Usar la herramienta MCP de Supabase (`apply_migration` con `project_id` del proyecto
`moiras-producciones`) o, si no hay acceso, pedir al usuario que la corra en el SQL Editor.

Verificar con:
```sql
select column_name from information_schema.columns
where table_name = 'whatsapp_conversaciones'
  and column_name in ('bot_datos_recopilados', 'bot_fallos_consecutivos');
```
Expected: 2 filas.

- [ ] **Step 3: Actualizar el tipo TypeScript**

En `src/types/index.ts`, dentro de `interface WhatsappConversacion` (línea 634), agregar:

```typescript
export interface WhatsappConversacion {
  id: string;
  cliente_id?: string;
  telefono_cliente: string;
  nombre_contacto?: string;
  modo: WhatsappModo;
  ultima_entrada_cliente_en?: string;
  asignado_a?: string;
  leido: boolean;
  created_at: string;
  updated_at: string;
  bot_datos_recopilados: Record<string, unknown>;
  bot_fallos_consecutivos: number;
}
```

- [ ] **Step 4: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos mencionando `WhatsappConversacion` o `bot_datos_recopilados`.

- [ ] **Step 5: Commit**

```bash
git add migrations.sql src/types/index.ts
git commit -m "feat(agente-whatsapp): agregar columnas de estado del bot a whatsapp_conversaciones"
```

---

### Task 2: Escalamiento por palabra clave (sin IA)

**Files:**
- Create: `src/config/agente-escalamiento.ts`

**Interfaces:**
- Produces:
  ```typescript
  export function coincideEscalamiento(texto: string): string | null
  ```
  Devuelve la palabra/frase que coincidió (para loguear el motivo), o `null` si no coincide.
  Consumido por la Tarea 9 (orquestador) — se revisa **antes** de llamar al modelo de IA.

- [ ] **Step 1: Escribir el archivo**

```typescript
// src/config/agente-escalamiento.ts

/**
 * Si el cliente escribe cualquiera de estas frases, la conversación escala a
 * humano de inmediato, sin pasar por el modelo de IA. Editable sin tocar
 * lógica del bot.
 */
export const FRASES_ESCALAMIENTO = [
  "hablar con alguien",
  "hablar con una persona",
  "hablar con un humano",
  "quiero hablar con",
  "ejecutivo",
  "persona real",
  "no entiendes",
  "no me entiendes",
  "no eres una persona",
  "eres un bot",
  "eres un robot",
];

/**
 * Revisa si el texto del cliente coincide con alguna frase de escalamiento.
 * Comparación insensible a mayúsculas/tildes básicas. Devuelve la frase que
 * coincidió (para dejarla como motivo del escalamiento) o null si no aplica.
 */
export function coincideEscalamiento(texto: string): string | null {
  const normalizado = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

  for (const frase of FRASES_ESCALAMIENTO) {
    const fraseNormalizada = frase
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    if (normalizado.includes(fraseNormalizada)) {
      return frase;
    }
  }
  return null;
}
```

- [ ] **Step 2: Verificación manual**

Run en una consola de Node rápida o un archivo temporal:
```typescript
import { coincideEscalamiento } from "@/config/agente-escalamiento";
console.log(coincideEscalamiento("Quiero HABLAR CON alguien porfa")); // "hablar con alguien"
console.log(coincideEscalamiento("cuánto cuesta un matrimonio"));      // null
```
Expected: primera línea imprime la frase, segunda imprime `null`.

- [ ] **Step 3: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 4: Commit**

```bash
git add src/config/agente-escalamiento.ts
git commit -m "feat(agente-whatsapp): detector de escalamiento por palabra clave"
```

---

### Task 3: Contenido de FAQs

**Files:**
- Create: `src/config/agente-faqs.ts`

**Interfaces:**
- Produces:
  ```typescript
  export interface FaqAgente { pregunta: string; respuesta: string }
  export const FAQS_AGENTE: FaqAgente[]
  export function textoFaqsParaPrompt(): string
  ```
  Consumido por la Tarea 6 (prompt del sistema).

- [ ] **Step 1: Escribir el archivo con contenido de partida**

Contenido genérico inicial — **el cliente debe revisar y reemplazar estos textos con la
información real de la empresa antes de poner el bot en producción** (precios reales, zonas de
cobertura reales, tiempos reales). Se deja funcional desde ya para no bloquear el resto del plan.

```typescript
// src/config/agente-faqs.ts

export interface FaqAgente {
  pregunta: string;
  respuesta: string;
}

/**
 * Preguntas frecuentes que el bot puede responder directamente. Contenido de
 * partida — reemplazar con la información real de la empresa antes de
 * activar el bot en producción.
 */
export const FAQS_AGENTE: FaqAgente[] = [
  {
    pregunta: "¿Cuánto cuesta un evento?",
    respuesta:
      "El precio depende del tipo de evento, la cantidad de invitados y los servicios que " +
      "necesites. Para darte un número real necesitamos algunos datos — te los voy a pedir " +
      "a continuación y luego un ejecutivo te confirma el presupuesto exacto.",
  },
  {
    pregunta: "¿En qué zonas trabajan?",
    respuesta: "Trabajamos principalmente en la Región Metropolitana. Cuéntame la comuna de tu evento y confirmamos cobertura.",
  },
  {
    pregunta: "¿Cuánto se demoran en responder una cotización?",
    respuesta: "Una vez que tengamos todos los datos de tu evento, un ejecutivo te contacta dentro de 48 horas hábiles con el presupuesto.",
  },
  {
    pregunta: "¿Qué servicios ofrecen?",
    respuesta: "Ofrecemos organización integral de eventos: producción, animación, banquetería, decoración y más, según el tipo de evento.",
  },
];

/** Arma el bloque de texto con todas las FAQs para incluir en el prompt del sistema. */
export function textoFaqsParaPrompt(): string {
  return FAQS_AGENTE.map((f, i) => `${i + 1}. ${f.pregunta}\n   ${f.respuesta}`).join("\n\n");
}
```

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Commit**

```bash
git add src/config/agente-faqs.ts
git commit -m "feat(agente-whatsapp): contenido inicial de FAQs (pendiente de revisión del cliente)"
```

---

### Task 4: Schemas de campos del evento + herramientas del modelo

**Files:**
- Create: `src/lib/whatsapp/agente/camposEvento.ts`
- Create: `src/lib/whatsapp/agente/herramientas.ts`

**Interfaces:**
- Consumes: `HORA_REGEX`, `TELEFONO_CL_REGEX` de `@/lib/validaciones/cotizacion`;
  `resolverOCrearCliente` de `@/lib/clientes/resolverOCrear`.
- Produces:
  ```typescript
  // camposEvento.ts
  export const CAMPOS_EVENTO = [...] as const // nombres válidos de campo
  export type CampoEvento = typeof CAMPOS_EVENTO[number]
  export const camposEventoSchema: ZodObject // validación completa (para crear_solicitud)
  export function coercionarCampo(nombre: CampoEvento, valorCrudo: string): unknown

  // herramientas.ts
  export const guardarCampoSchema: ZodObject
  export const escalarSchema: ZodObject
  export const confirmarConsentimientoSchema: ZodObject
  export const crearSolicitudSchema: ZodObject
  export async function ejecutarGuardarCampo(admin, conversacionId, datosActuales, args): Promise<{ok: boolean; datos?: Record<string, unknown>}>
  export async function ejecutarConfirmarConsentimiento(admin, conversacionId, datosActuales, args): Promise<{ok: boolean; datos: Record<string, unknown>}>
  export async function ejecutarEscalar(admin, conversacionId, args): Promise<{ok: true; mensaje: string}>
  export async function ejecutarCrearSolicitud(admin, conversacionId, datosActuales): Promise<{ok: boolean; mensaje: string}>
  ```
  Consumido por la Tarea 9 (orquestador).

- [ ] **Step 1: Escribir `camposEvento.ts`**

```typescript
// src/lib/whatsapp/agente/camposEvento.ts
import { z } from "zod";
import { HORA_REGEX, TELEFONO_CL_REGEX } from "@/lib/validaciones/cotizacion";

export const CAMPOS_EVENTO = [
  "tipo_evento",
  "fecha_evento",
  "hora_inicio",
  "hora_termino",
  "lugar_evento",
  "region",
  "nombre_cliente",
  "nombre_pareja",
  "email",
  "telefono",
  "num_invitados",
  "servicios",
  "descripcion",
  "como_conocio",
  "presupuesto_estimado",
] as const;

export type CampoEvento = (typeof CAMPOS_EVENTO)[number];

/** Mismos campos y mismas reglas que el cotizador web, sin consentimiento ni turnstile. */
export const camposEventoSchema = z.object({
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
  fecha_evento: z.string().min(1),
  hora_inicio: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  hora_termino: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
  lugar_evento: z.string().min(1),
  region: z.string().min(1),
  nombre_cliente: z.string().min(1),
  nombre_pareja: z.string().optional(),
  email: z.string().email(),
  telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678"),
  num_invitados: z.number().int().positive(),
  servicios: z.array(z.string()).min(1),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
});

/**
 * El modelo siempre manda el valor de un campo como texto plano (así definimos
 * la herramienta `guardar_campo`). Esta función lo convierte al tipo real que
 * espera `camposEventoSchema` antes de validarlo campo por campo.
 */
export function coercionarCampo(nombre: CampoEvento, valorCrudo: string): unknown {
  if (nombre === "num_invitados") {
    const n = parseInt(valorCrudo.replace(/\D/g, ""), 10);
    return Number.isNaN(n) ? valorCrudo : n;
  }
  if (nombre === "servicios") {
    return valorCrudo
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return valorCrudo;
}
```

- [ ] **Step 2: Escribir `herramientas.ts`**

```typescript
// src/lib/whatsapp/agente/herramientas.ts
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CAMPOS_EVENTO, camposEventoSchema, coercionarCampo, type CampoEvento } from "./camposEvento";
import { resolverOCrearCliente } from "@/lib/clientes/resolverOCrear";

const CONSENTIMIENTO_TIPO = "whatsapp_bot_consentimiento";
const CONSENTIMIENTO_TEXTO_VERSION = "agente-whatsapp-v1";

export const guardarCampoSchema = z.object({
  nombre: z.enum(CAMPOS_EVENTO),
  valor: z.string().min(1),
});

export const escalarSchema = z.object({
  motivo: z.string().min(1),
});

export const confirmarConsentimientoSchema = z.object({
  acepta: z.boolean(),
});

export const crearSolicitudSchema = z.object({});

/**
 * Guarda un campo del evento en bot_datos_recopilados. Valida el campo
 * individual antes de guardar — si no pasa, no se guarda nada y se le avisa
 * al llamador que falló (cuenta como 1 fallo en el orquestador).
 */
export async function ejecutarGuardarCampo(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>,
  args: z.infer<typeof guardarCampoSchema>
): Promise<{ ok: boolean; datos?: Record<string, unknown> }> {
  const nombre = args.nombre as CampoEvento;
  const valorCoercionado = coercionarCampo(nombre, args.valor);

  const campoSchema = camposEventoSchema.pick({ [nombre]: true } as Record<CampoEvento, true>);
  const validacion = campoSchema.safeParse({ [nombre]: valorCoercionado });
  if (!validacion.success) {
    return { ok: false };
  }

  const datosActualizados = { ...datosActuales, [nombre]: valorCoercionado };
  const { error } = await admin
    .from("whatsapp_conversaciones")
    .update({ bot_datos_recopilados: datosActualizados })
    .eq("id", conversacionId);

  if (error) {
    console.error("Error guardando campo del bot:", error);
    return { ok: false };
  }
  return { ok: true, datos: datosActualizados };
}

/** Guarda si el cliente aceptó o no el consentimiento (Ley 21.719). */
export async function ejecutarConfirmarConsentimiento(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>,
  args: z.infer<typeof confirmarConsentimientoSchema>
): Promise<{ ok: boolean; datos: Record<string, unknown> }> {
  const datosActualizados = { ...datosActuales, consentimiento_confirmado: args.acepta };
  const { error } = await admin
    .from("whatsapp_conversaciones")
    .update({ bot_datos_recopilados: datosActualizados })
    .eq("id", conversacionId);

  if (error) {
    console.error("Error guardando consentimiento del bot:", error);
    return { ok: false, datos: datosActuales };
  }
  return { ok: true, datos: datosActualizados };
}

/** Pasa la conversación a modo humano y registra el motivo. Siempre "exitoso". */
export async function ejecutarEscalar(
  admin: SupabaseClient,
  conversacionId: string,
  args: z.infer<typeof escalarSchema>
): Promise<{ ok: true; mensaje: string }> {
  await admin
    .from("whatsapp_conversaciones")
    .update({ modo: "humano", bot_fallos_consecutivos: 0 })
    .eq("id", conversacionId);

  await admin.from("actividades").insert({
    entidad_tipo: "whatsapp_conversacion",
    entidad_id: conversacionId,
    tipo: "whatsapp_bot_escalado",
    actor_tipo: "sistema",
    datos: { motivo: args.motivo },
  });

  return {
    ok: true,
    mensaje: "En un momento te ayuda alguien de nuestro equipo. ¡Gracias por tu paciencia!",
  };
}

/**
 * Crea la Solicitud si y solo si todos los campos obligatorios están
 * completos y el cliente ya confirmó el consentimiento. Si no se cumple, se
 * ignora sin error — el modelo se apuró, la conversación sigue.
 */
export async function ejecutarCrearSolicitud(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>
): Promise<{ ok: boolean; mensaje: string }> {
  if (datosActuales.consentimiento_confirmado !== true) {
    return { ok: false, mensaje: "" };
  }

  const validacion = camposEventoSchema.safeParse(datosActuales);
  if (!validacion.success) {
    return { ok: false, mensaje: "" };
  }
  const data = validacion.data;

  let clienteId: string;
  try {
    clienteId = await resolverOCrearCliente(admin, {
      nombre_cliente: data.nombre_cliente,
      nombre_pareja: data.nombre_pareja,
      email: data.email,
      telefono: data.telefono,
    });
  } catch (err) {
    console.error("Error resolviendo cliente desde el bot:", err);
    return { ok: false, mensaje: "" };
  }

  const { data: inserted, error } = await admin
    .from("cotizaciones")
    .insert({ ...data, cliente_id: clienteId, origen: "whatsapp", estado: "nueva" })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error("Error creando solicitud desde el bot:", error);
    return { ok: false, mensaje: "" };
  }

  const cotizacionId = inserted.id as string;

  await admin.from("consentimientos").insert({
    lead_id: cotizacionId,
    cliente_id: clienteId,
    tipo: CONSENTIMIENTO_TIPO,
    texto_version: CONSENTIMIENTO_TEXTO_VERSION,
    ip: null,
    user_agent: "whatsapp-bot",
  });

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: cotizacionId,
    cliente_id: clienteId,
    tipo: "lead_creado",
    actor_tipo: "sistema",
    datos: { origen: "whatsapp", tipo_evento: data.tipo_evento, creado_por: "agente_ia" },
  });

  return {
    ok: true,
    mensaje:
      "¡Listo! Ya registramos tu solicitud. Un ejecutivo te va a contactar dentro de las " +
      "próximas 48 horas hábiles con tu cotización. ¡Gracias!",
  };
}
```

- [ ] **Step 3: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos en `camposEvento.ts` ni `herramientas.ts`.

- [ ] **Step 4: Commit**

```bash
git add src/lib/whatsapp/agente/camposEvento.ts src/lib/whatsapp/agente/herramientas.ts
git commit -m "feat(agente-whatsapp): schemas y ejecutores de las herramientas del bot"
```

---

### Task 5: Cliente NVIDIA NIM (texto + tool calling)

**Files:**
- Create: `src/lib/whatsapp/agente/clienteNim.ts`

**Interfaces:**
- Consumes: `process.env.NVIDIA_NIM_API_KEY`.
- Produces:
  ```typescript
  export interface ToolCallModelo { nombre: string; argumentos: Record<string, unknown> }
  export interface RespuestaModelo {
    ok: boolean;
    contenido?: string;
    toolCalls?: ToolCallModelo[];
  }
  export async function llamarModeloConHerramientas(mensajes: Array<{role: "system"|"user"|"assistant"; content: string}>): Promise<RespuestaModelo>
  ```
  Consumido por la Tarea 9 (orquestador).

- [ ] **Step 1: Instalar el SDK de OpenAI (compatible con NVIDIA NIM)**

Run: `pnpm add openai`
Expected: se agrega `openai` a `dependencies` en `package.json`.

- [ ] **Step 2: Escribir el cliente**

```typescript
// src/lib/whatsapp/agente/clienteNim.ts
import OpenAI from "openai";

const MODELO_NIM = "nvidia/llama-3.1-nemotron-ultra-253b-v1";

const HERRAMIENTAS_MODELO = [
  {
    type: "function" as const,
    function: {
      name: "guardar_campo",
      description: "Guarda un dato del evento que el cliente ya entregó.",
      parameters: {
        type: "object",
        properties: {
          nombre: {
            type: "string",
            enum: [
              "tipo_evento", "fecha_evento", "hora_inicio", "hora_termino", "lugar_evento",
              "region", "nombre_cliente", "nombre_pareja", "email", "telefono",
              "num_invitados", "servicios", "descripcion", "como_conocio", "presupuesto_estimado",
            ],
          },
          valor: { type: "string" },
        },
        required: ["nombre", "valor"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "confirmar_consentimiento",
      description: "Registra si el cliente aceptó o no el uso de sus datos para gestionar la solicitud.",
      parameters: {
        type: "object",
        properties: { acepta: { type: "boolean" } },
        required: ["acepta"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "escalar",
      description: "Pasa la conversación a un humano del equipo cuando el cliente lo pide, se frustra, o pregunta algo fuera de tu alcance.",
      parameters: {
        type: "object",
        properties: { motivo: { type: "string" } },
        required: ["motivo"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "crear_solicitud",
      description: "Crea la solicitud del evento una vez que ya tienes todos los datos y el cliente confirmó el consentimiento.",
      parameters: { type: "object", properties: {} },
    },
  },
];

export interface ToolCallModelo {
  nombre: string;
  argumentos: Record<string, unknown>;
}

export interface RespuestaModelo {
  ok: boolean;
  contenido?: string;
  toolCalls?: ToolCallModelo[];
}

/**
 * Llama al modelo de NVIDIA NIM con las 4 herramientas del bot disponibles.
 * Nunca lanza excepciones: cualquier error de red o de la API se devuelve
 * como { ok: false }.
 */
export async function llamarModeloConHerramientas(
  mensajes: Array<{ role: "system" | "user" | "assistant"; content: string }>
): Promise<RespuestaModelo> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    console.error("Falta NVIDIA_NIM_API_KEY en las variables de entorno");
    return { ok: false };
  }

  const cliente = new OpenAI({ apiKey, baseURL: "https://integrate.api.nvidia.com/v1" });

  try {
    const respuesta = await cliente.chat.completions.create({
      model: MODELO_NIM,
      messages: mensajes,
      tools: HERRAMIENTAS_MODELO,
      temperature: 0.3,
      max_tokens: 400,
    });

    const mensaje = respuesta.choices[0]?.message;
    if (!mensaje) return { ok: false };

    const toolCalls: ToolCallModelo[] = (mensaje.tool_calls ?? [])
      .filter((tc) => tc.type === "function")
      .map((tc) => {
        let argumentos: Record<string, unknown> = {};
        try {
          argumentos = JSON.parse(tc.function.arguments);
        } catch {
          argumentos = {};
        }
        return { nombre: tc.function.name, argumentos };
      });

    return { ok: true, contenido: mensaje.content ?? undefined, toolCalls };
  } catch (err) {
    console.error("Error llamando al modelo de NVIDIA NIM:", err);
    return { ok: false };
  }
}
```

- [ ] **Step 3: Agregar la variable de entorno**

Agregar `NVIDIA_NIM_API_KEY` a `.env.local` (el usuario provee el valor real) y a la tabla de
variables de entorno en `CLAUDE.md`.

- [ ] **Step 4: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 5: Commit**

```bash
git add src/lib/whatsapp/agente/clienteNim.ts package.json pnpm-lock.yaml CLAUDE.md
git commit -m "feat(agente-whatsapp): cliente de NVIDIA NIM con tool calling"
```

---

### Task 6: Prompt del sistema

**Files:**
- Create: `src/lib/whatsapp/agente/promptSistema.ts`

**Interfaces:**
- Consumes: `textoFaqsParaPrompt` de `@/config/agente-faqs`, `CAMPOS_EVENTO` de `./camposEvento`.
- Produces:
  ```typescript
  export function construirPromptSistema(datosActuales: Record<string, unknown>): string
  ```
  Consumido por la Tarea 9 (orquestador).

- [ ] **Step 1: Escribir el archivo**

```typescript
// src/lib/whatsapp/agente/promptSistema.ts
import { textoFaqsParaPrompt } from "@/config/agente-faqs";
import { CAMPOS_EVENTO } from "./camposEvento";

const ETIQUETAS_CAMPO: Record<string, string> = {
  tipo_evento: "Tipo de evento (boda, graduacion, cumpleanos, corporativo, otro)",
  fecha_evento: "Fecha del evento",
  hora_inicio: "Hora de inicio (HH:MM)",
  hora_termino: "Hora de término (HH:MM)",
  lugar_evento: "Lugar del evento",
  region: "Región",
  nombre_cliente: "Nombre del cliente",
  nombre_pareja: "Nombre de la pareja (opcional, solo si aplica)",
  email: "Correo electrónico",
  telefono: "Teléfono",
  num_invitados: "Número de invitados",
  servicios: "Servicios que necesita (lista)",
  descripcion: "Descripción adicional (opcional)",
  como_conocio: "Cómo conoció la empresa (opcional)",
  presupuesto_estimado: "Presupuesto estimado (opcional)",
};

/**
 * Arma el prompt del sistema para cada turno, incluyendo qué campos ya se
 * tienen y cuáles faltan, para que el modelo sepa qué preguntar a
 * continuación.
 */
export function construirPromptSistema(datosActuales: Record<string, unknown>): string {
  const faltantes = CAMPOS_EVENTO.filter(
    (campo) => !["nombre_pareja", "descripcion", "como_conocio", "presupuesto_estimado"].includes(campo) &&
      datosActuales[campo] === undefined
  );

  return `Eres el asistente de WhatsApp de Moiras Producciones, una empresa de organización de
eventos en Chile. Tu trabajo es conversar de forma breve y clara (nivel de conversación mínimo,
no necesitas ser elocuente) para: responder preguntas frecuentes, y recopilar los datos
necesarios para crear una Solicitud de cotización.

Preguntas frecuentes que puedes responder directamente:
${textoFaqsParaPrompt()}

Datos que necesitas recopilar, uno a la vez, en el orden que el cliente los mencione (usa la
herramienta guardar_campo apenas el cliente entregue un dato):
${CAMPOS_EVENTO.map((c) => `- ${ETIQUETAS_CAMPO[c]}`).join("\n")}

Campos que todavía faltan en esta conversación: ${faltantes.length > 0 ? faltantes.join(", ") : "ninguno — ya están todos"}.

Cuando ya tengas todos los campos obligatorios, usa confirmar_consentimiento preguntando antes
si el cliente acepta que usemos sus datos para gestionar la solicitud (debe responder que sí
explícitamente). Solo después de que acepte, usa crear_solicitud.

Si el cliente pide hablar con una persona, se frustra, o pregunta algo que no sabes responder,
usa la herramienta escalar con un motivo breve. No inventes información que no tengas.`;
}
```

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Commit**

```bash
git add src/lib/whatsapp/agente/promptSistema.ts
git commit -m "feat(agente-whatsapp): prompt del sistema del bot"
```

---

### Task 7: Transcripción de audio

**Files:**
- Create: `src/lib/whatsapp/agente/transcribirAudio.ts`

**Interfaces:**
- Consumes: `process.env.GROQ_API_KEY`.
- Produces:
  ```typescript
  export async function transcribirAudio(audioBuffer: ArrayBuffer, mimeType: string): Promise<{ok: boolean; texto?: string}>
  ```
  Consumido por la Tarea 9 (orquestador).

- [ ] **Step 1: Escribir el archivo**

```typescript
// src/lib/whatsapp/agente/transcribirAudio.ts
import OpenAI from "openai";
import { toFile } from "openai/uploads";

const MODELO_WHISPER = "whisper-large-v3-turbo";

/**
 * Transcribe un audio de WhatsApp a texto usando Groq (capa gratuita,
 * API compatible con OpenAI). Nunca lanza: cualquier fallo se devuelve como
 * { ok: false }.
 */
export async function transcribirAudio(
  audioBuffer: ArrayBuffer,
  mimeType: string
): Promise<{ ok: boolean; texto?: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("Falta GROQ_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
    const extension = mimeType.split("/")[1]?.split(";")[0] ?? "ogg";
    const archivo = await toFile(Buffer.from(audioBuffer), `audio.${extension}`);

    const resultado = await cliente.audio.transcriptions.create({
      file: archivo,
      model: MODELO_WHISPER,
      language: "es",
    });

    return { ok: true, texto: resultado.text };
  } catch (err) {
    console.error("Error transcribiendo audio de WhatsApp:", err);
    return { ok: false };
  }
}
```

- [ ] **Step 2: Agregar la variable de entorno**

Agregar `GROQ_API_KEY` a `.env.local` y a la tabla de variables de entorno en `CLAUDE.md`.

- [ ] **Step 3: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 4: Commit**

```bash
git add src/lib/whatsapp/agente/transcribirAudio.ts CLAUDE.md
git commit -m "feat(agente-whatsapp): transcripción de audio con Groq Whisper"
```

---

### Task 8: Descripción de imagen y video

**Files:**
- Create: `src/lib/whatsapp/agente/describirImagen.ts`
- Create: `src/lib/whatsapp/agente/extraerFotogramaVideo.ts`

**Interfaces:**
- Consumes: `process.env.GROQ_API_KEY`.
- Produces:
  ```typescript
  // extraerFotogramaVideo.ts
  export async function extraerPrimerFotograma(videoBuffer: ArrayBuffer): Promise<Buffer | null>

  // describirImagen.ts
  export async function describirImagen(imagenBuffer: Buffer, mimeType: string): Promise<{ok: boolean; descripcion?: string}>
  ```
  Consumido por la Tarea 9 (orquestador).

- [ ] **Step 1: Instalar dependencias de extracción de video**

Run: `pnpm add fluent-ffmpeg @ffmpeg-installer/ffmpeg`
Run: `pnpm add -D @types/fluent-ffmpeg`

- [ ] **Step 2: Escribir `extraerFotogramaVideo.ts`**

```typescript
// src/lib/whatsapp/agente/extraerFotogramaVideo.ts
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import { writeFile, readFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

ffmpeg.setFfmpegPath(ffmpegPath.path);

/**
 * Extrae el primer fotograma de un video como imagen JPEG. Devuelve null si
 * falla (video corrupto, formato no soportado, etc.) — nunca lanza.
 */
export async function extraerPrimerFotograma(videoBuffer: ArrayBuffer): Promise<Buffer | null> {
  const id = crypto.randomUUID();
  const videoPath = path.join(tmpdir(), `${id}.mp4`);
  const framePath = path.join(tmpdir(), `${id}.jpg`);

  try {
    await writeFile(videoPath, Buffer.from(videoBuffer));

    await new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({ count: 1, timestamps: [0], filename: `${id}.jpg`, folder: tmpdir() })
        .on("end", () => resolve())
        .on("error", (err) => reject(err));
    });

    const frame = await readFile(framePath);
    return frame;
  } catch (err) {
    console.error("Error extrayendo fotograma de video:", err);
    return null;
  } finally {
    await unlink(videoPath).catch(() => {});
    await unlink(framePath).catch(() => {});
  }
}
```

- [ ] **Step 3: Escribir `describirImagen.ts`**

```typescript
// src/lib/whatsapp/agente/describirImagen.ts
import OpenAI from "openai";

const MODELO_VISION = "llama-3.2-90b-vision-preview";

/**
 * Describe una imagen (o el primer fotograma de un video) usando Groq
 * (capa gratuita, API compatible con OpenAI). Nunca lanza: cualquier fallo
 * se devuelve como { ok: false }.
 */
export async function describirImagen(
  imagenBuffer: Buffer,
  mimeType: string
): Promise<{ ok: boolean; descripcion?: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("Falta GROQ_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
    const base64 = imagenBuffer.toString("base64");

    const respuesta = await cliente.chat.completions.create({
      model: MODELO_VISION,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe brevemente qué se ve en esta imagen, en español, en una frase. Es un mensaje de un cliente de una empresa de eventos.",
            },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } },
          ],
        },
      ],
      max_tokens: 150,
    });

    const descripcion = respuesta.choices[0]?.message?.content;
    if (!descripcion) return { ok: false };
    return { ok: true, descripcion };
  } catch (err) {
    console.error("Error describiendo imagen de WhatsApp:", err);
    return { ok: false };
  }
}
```

- [ ] **Step 4: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 5: Commit**

```bash
git add src/lib/whatsapp/agente/describirImagen.ts src/lib/whatsapp/agente/extraerFotogramaVideo.ts package.json pnpm-lock.yaml
git commit -m "feat(agente-whatsapp): descripción de imagen y video con Groq Vision"
```

---

### Task 9: Orquestador del turno del bot

**Files:**
- Create: `src/lib/whatsapp/agente/responder.ts`

**Interfaces:**
- Consumes: `coincideEscalamiento` (Tarea 2), `construirPromptSistema` (Tarea 6),
  `llamarModeloConHerramientas` (Tarea 5), `transcribirAudio` (Tarea 7),
  `describirImagen` + `extraerPrimerFotograma` (Tarea 8),
  `ejecutarGuardarCampo` / `ejecutarConfirmarConsentimiento` / `ejecutarEscalar` /
  `ejecutarCrearSolicitud` + los 4 schemas Zod (Tarea 4), `enviarTextoLibre` (Tarea 10).
- Produces:
  ```typescript
  export async function procesarTurnoBot(conversacionId: string): Promise<void>
  ```
  Consumido por la Tarea 12 (webhook).

- [ ] **Step 1: Escribir el orquestador**

```typescript
// src/lib/whatsapp/agente/responder.ts
import { createAdminClient } from "@/lib/supabase/server";
import { coincideEscalamiento } from "@/config/agente-escalamiento";
import { construirPromptSistema } from "./promptSistema";
import { llamarModeloConHerramientas } from "./clienteNim";
import { transcribirAudio } from "./transcribirAudio";
import { describirImagen } from "./describirImagen";
import { extraerPrimerFotograma } from "./extraerFotogramaVideo";
import {
  guardarCampoSchema,
  escalarSchema,
  confirmarConsentimientoSchema,
  ejecutarGuardarCampo,
  ejecutarConfirmarConsentimiento,
  ejecutarEscalar,
  ejecutarCrearSolicitud,
} from "./herramientas";
import { enviarTextoLibre } from "@/lib/whatsapp/enviarTextoLibre";

const MAX_FALLOS = 2;
const MENSAJE_FALLO =
  "Tuvimos un problema técnico. En un momento te ayuda alguien de nuestro equipo. ¡Gracias por tu paciencia!";
const MAX_MENSAJES_HISTORIAL = 10;

/**
 * Procesa un turno completo del bot para una conversación: arma el contexto,
 * llama al modelo, ejecuta las herramientas válidas, y manda la respuesta
 * por WhatsApp. Nunca lanza — cualquier fallo interno se traduce en un
 * incremento del contador de fallos o en escalamiento.
 */
export async function procesarTurnoBot(conversacionId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: conversacion } = await admin
    .from("whatsapp_conversaciones")
    .select("telefono_cliente, bot_datos_recopilados, bot_fallos_consecutivos, modo")
    .eq("id", conversacionId)
    .single();

  if (!conversacion || conversacion.modo !== "agente_ia") return;

  const { data: mensajesRecientes } = await admin
    .from("whatsapp_mensajes")
    .select("direccion, tipo, contenido")
    .eq("conversacion_id", conversacionId)
    .order("created_at", { ascending: false })
    .limit(MAX_MENSAJES_HISTORIAL);

  const historial = (mensajesRecientes ?? []).reverse();
  const ultimoMensaje = historial[historial.length - 1];
  if (!ultimoMensaje || ultimoMensaje.direccion !== "entrante") return;

  const textoEntrante = ultimoMensaje.contenido ?? "";

  // 1. Escalamiento por palabra clave — corre siempre, sin IA.
  const motivoEscalamiento = coincideEscalamiento(textoEntrante);
  if (motivoEscalamiento) {
    const resultado = await ejecutarEscalar(admin, conversacionId, { motivo: `Palabra clave: ${motivoEscalamiento}` });
    await enviarTextoLibre(conversacion.telefono_cliente, resultado.mensaje);
    return;
  }

  let datosActuales = (conversacion.bot_datos_recopilados ?? {}) as Record<string, unknown>;
  let fallos = conversacion.bot_fallos_consecutivos ?? 0;
  let huboFallo = false;

  // 2. Armar el mensaje del modelo (arriba ya se transcribió/describió multimedia
  //    en la Tarea 12 antes de guardar el mensaje entrante, así que textoEntrante
  //    ya viene siempre como texto plano acá).
  const mensajesModelo: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: construirPromptSistema(datosActuales) },
    ...historial.map((m) => ({
      role: (m.direccion === "entrante" ? "user" : "assistant") as "user" | "assistant",
      content: m.contenido ?? "",
    })),
  ];

  const respuestaModelo = await llamarModeloConHerramientas(mensajesModelo);

  if (!respuestaModelo.ok) {
    huboFallo = true;
  } else {
    for (const toolCall of respuestaModelo.toolCalls ?? []) {
      if (toolCall.nombre === "guardar_campo") {
        const parsed = guardarCampoSchema.safeParse(toolCall.argumentos);
        if (!parsed.success) {
          huboFallo = true;
          continue;
        }
        const resultado = await ejecutarGuardarCampo(admin, conversacionId, datosActuales, parsed.data);
        if (resultado.ok && resultado.datos) datosActuales = resultado.datos;
        else huboFallo = true;
      } else if (toolCall.nombre === "confirmar_consentimiento") {
        const parsed = confirmarConsentimientoSchema.safeParse(toolCall.argumentos);
        if (!parsed.success) {
          huboFallo = true;
          continue;
        }
        const resultado = await ejecutarConfirmarConsentimiento(admin, conversacionId, datosActuales, parsed.data);
        datosActuales = resultado.datos;
      } else if (toolCall.nombre === "escalar") {
        const parsed = escalarSchema.safeParse(toolCall.argumentos);
        const resultado = await ejecutarEscalar(admin, conversacionId, parsed.success ? parsed.data : { motivo: "Sin motivo especificado" });
        await enviarTextoLibre(conversacion.telefono_cliente, resultado.mensaje);
        return;
      } else if (toolCall.nombre === "crear_solicitud") {
        const resultado = await ejecutarCrearSolicitud(admin, conversacionId, datosActuales);
        if (resultado.ok) {
          await enviarTextoLibre(conversacion.telefono_cliente, resultado.mensaje);
          await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: 0 }).eq("id", conversacionId);
          return;
        }
        // Se ignora silenciosamente si aún faltan datos o consentimiento — no es un fallo.
      }
    }
  }

  // 3. Contador de fallos y respuesta final.
  if (huboFallo) {
    fallos += 1;
    if (fallos >= MAX_FALLOS) {
      const resultado = await ejecutarEscalar(admin, conversacionId, { motivo: "El bot falló repetidamente" });
      await enviarTextoLibre(conversacion.telefono_cliente, MENSAJE_FALLO);
      return;
    }
    await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: fallos }).eq("id", conversacionId);
  } else {
    await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: 0 }).eq("id", conversacionId);
  }

  const textoRespuesta = respuestaModelo.contenido?.trim();
  if (textoRespuesta) {
    await enviarTextoLibre(conversacion.telefono_cliente, textoRespuesta);
  }
}

/** Transcribe o describe multimedia antes de que el orquestador lo trate como texto. Usado por el webhook (Tarea 12). */
export async function convertirMultimediaATexto(
  tipo: "audio" | "imagen" | "video",
  buffer: ArrayBuffer,
  mimeType: string
): Promise<{ ok: boolean; texto?: string }> {
  if (tipo === "audio") {
    const resultado = await transcribirAudio(buffer, mimeType);
    return resultado.ok ? { ok: true, texto: resultado.texto } : { ok: false };
  }

  const imagenBuffer =
    tipo === "video" ? await extraerPrimerFotograma(buffer) : Buffer.from(buffer);
  if (!imagenBuffer) return { ok: false };

  const resultado = await describirImagen(imagenBuffer, tipo === "video" ? "image/jpeg" : mimeType);
  return resultado.ok ? { ok: true, texto: `[El cliente envió una ${tipo}]: ${resultado.descripcion}` } : { ok: false };
}
```

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Commit**

```bash
git add src/lib/whatsapp/agente/responder.ts
git commit -m "feat(agente-whatsapp): orquestador del turno del bot"
```

---

### Task 10: Extraer `enviarTextoLibre` (refactor compartido)

**Files:**
- Create: `src/lib/whatsapp/enviarTextoLibre.ts`
- Modify: `src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`

**Interfaces:**
- Produces:
  ```typescript
  export type ResultadoEnvioTexto = { ok: true; waMessageId?: string } | { ok: false; error: string }
  export async function enviarTextoLibre(telefono: string, texto: string): Promise<ResultadoEnvioTexto>
  ```
  Consumido por la Tarea 9 (orquestador) y por esta misma tarea (ruta de envío manual).

- [ ] **Step 1: Escribir el archivo extraído**

```typescript
// src/lib/whatsapp/enviarTextoLibre.ts
const GRAPH_API_VERSION = "v21.0";

export type ResultadoEnvioTexto =
  | { ok: true; waMessageId?: string }
  | { ok: false; error: string };

/**
 * Manda un mensaje de texto libre de WhatsApp (dentro de la ventana de 24h).
 * Nunca lanza excepciones: cualquier fallo se devuelve como { ok: false, error }.
 */
export async function enviarTextoLibre(telefono: string, texto: string): Promise<ResultadoEnvioTexto> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      error: "Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno",
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: telefono,
          type: "text",
          text: { body: texto },
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error?.message ?? "No se pudo enviar el mensaje" };
    }
    return { ok: true, waMessageId: data?.messages?.[0]?.id };
  } catch (err) {
    console.error("Error llamando a la API de WhatsApp:", err);
    return { ok: false, error: "No se pudo enviar el mensaje" };
  }
}
```

- [ ] **Step 2: Usar la función extraída en la ruta de envío manual**

En `src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`, reemplazar el bloque de
envío de texto libre (rama `"contenido" in parsed.data`) para usar `enviarTextoLibre` en vez del
`fetch` inline, y forzar `modo='humano'` al enviar manualmente (auto-pausa de seguridad):

```typescript
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { enviarPlantillaWhatsapp } from "@/lib/whatsapp/enviar";
import { enviarTextoLibre } from "@/lib/whatsapp/enviarTextoLibre";

const VENTANA_HORAS = 24;

const mensajeSchema = z.union([
  z.object({ contenido: z.string().trim().min(1) }),
  z.object({ plantilla_id: z.string().uuid(), variables: z.array(z.string()).optional() }),
]);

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = mensajeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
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

  let waMessageId: string | undefined;
  let contenidoParaGuardar: string;
  let tipoParaGuardar: "texto" | "plantilla";

  if ("contenido" in parsed.data) {
    if (!dentroDeVentana) {
      return NextResponse.json(
        { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
        { status: 400 }
      );
    }

    const resultado = await enviarTextoLibre(conversacion.telefono_cliente, parsed.data.contenido);
    if (!resultado.ok) {
      console.error("Error de la API de WhatsApp:", resultado.error);
      return NextResponse.json({ error: resultado.error }, { status: 502 });
    }
    waMessageId = resultado.waMessageId;
    contenidoParaGuardar = parsed.data.contenido;
    tipoParaGuardar = "texto";
  } else {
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
  }

  const { error: insertError } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: id,
    wa_message_id: waMessageId,
    direccion: "saliente",
    tipo: tipoParaGuardar,
    contenido: contenidoParaGuardar,
    estado_entrega: "enviado",
    enviado_por: permiso.userId,
  });

  if (insertError) {
    console.error("Error guardando mensaje saliente de WhatsApp:", insertError);
  }

  // Auto-pausa de seguridad: si el bot seguía activo, un mensaje manual lo apaga.
  await admin.from("whatsapp_conversaciones").update({ modo: "humano" }).eq("id", id);

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Verificar que compila**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Verificación manual de regresión**

Con `pnpm dev`, entrar a `/admin/whatsapp`, abrir una conversación dentro de la ventana de 24h,
mandar un mensaje manual. Expected: se guarda igual que antes, y la conversación queda en
`modo='humano'` (confirmar en Supabase).

- [ ] **Step 4: Commit**

```bash
git add "src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts" src/lib/whatsapp/enviarTextoLibre.ts
git commit -m "refactor(agente-whatsapp): extraer enviarTextoLibre + auto-pausa del bot al enviar manual"
```

---

### Task 11: Editar mensaje del bot ya enviado

**Files:**
- Create: `src/app/api/admin/whatsapp/mensajes/[id]/route.ts`

**Interfaces:**
- Produces: `PATCH /api/admin/whatsapp/mensajes/[id]` — body `{ contenido: string }`, requiere
  permiso `whatsapp:edit`. Consumido por la Tarea 13 (UI).

- [ ] **Step 1: Escribir la ruta**

```typescript
// src/app/api/admin/whatsapp/mensajes/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z.object({
  contenido: z.string().trim().min(1),
});

type Params = { params: Promise<{ id: string }> };

/**
 * Corrige el texto de un mensaje ya guardado (típicamente uno del bot con un
 * error de tipeo/gramática). Solo corrige el registro histórico — no
 * reenvía nada al cliente, que ya recibió el mensaje original por WhatsApp.
 */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar WhatsApp" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("whatsapp_mensajes")
    .update({ contenido: parsed.data.contenido })
    .eq("id", id)
    .eq("direccion", "saliente");

  if (error) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Commit**

```bash
git add "src/app/api/admin/whatsapp/mensajes/[id]/route.ts"
git commit -m "feat(agente-whatsapp): ruta para corregir mensajes salientes ya enviados"
```

---

### Task 12: Enganchar el bot en el webhook

**Files:**
- Modify: `src/app/api/webhooks/whatsapp/route.ts`

**Interfaces:**
- Consumes: `procesarTurnoBot`, `convertirMultimediaATexto` (Tarea 9).
- Produces: sin cambios de comportamiento externo para clientes en `modo='humano'` — este es
  un refactor aditivo.

- [ ] **Step 1: Agregar el enganche del bot**

En `src/app/api/webhooks/whatsapp/route.ts`, importar las funciones nuevas y, después de
guardar cada mensaje entrante (línea donde hoy se hace `await admin.from("whatsapp_mensajes").insert(...)`),
agregar la lógica para convertir multimedia a texto **antes** de guardar el mensaje (para que
el bot tenga texto plano que procesar), y llamar al orquestador si `modo='agente_ia'`:

```typescript
// Agregar el import junto a los demás:
import { procesarTurnoBot, convertirMultimediaATexto } from "@/lib/whatsapp/agente/responder";
```

Dentro del `for (const mensaje of (value.messages ?? []) as MetaMensaje[])`, después de
calcular `contenido`/`mediaPath`/`mediaMime` (bloque de if/else if por `mensaje.type`) y antes
del `await admin.from("whatsapp_mensajes").insert({...})`, agregar:

```typescript
          // Si es audio/imagen/video, convertir a texto para que el bot lo entienda
          // (solo aplica si la conversación está en modo agente_ia — se resuelve más abajo).
          let contenidoParaBot: string | undefined = contenido;
          if ((tipo === "audio" || tipo === "imagen" || tipo === "video") && mediaPath) {
            const { data: archivoDescargado } = await admin.storage.from("whatsapp-media").download(mediaPath);
            if (archivoDescargado) {
              const buffer = await archivoDescargado.arrayBuffer();
              const tipoMultimedia = tipo === "imagen" ? "imagen" : tipo === "video" ? "video" : "audio";
              const resultado = await convertirMultimediaATexto(tipoMultimedia, buffer, mediaMime ?? "application/octet-stream");
              if (resultado.ok) contenidoParaBot = resultado.texto;
            }
          }
```

Y modificar el `insert` para que, si es multimedia y se logró convertir, el mensaje guardado
lleve ese texto en `contenido` (así el bot y el panel ven lo mismo):

```typescript
          await admin.from("whatsapp_mensajes").insert({
            conversacion_id: conversacionId,
            wa_message_id: mensaje.id,
            direccion: "entrante",
            tipo,
            contenido: contenidoParaBot ?? contenido,
            media_path: mediaPath,
            media_mime_type: mediaMime,
          });
```

Después del `await admin.from("whatsapp_conversaciones").update({ ultima_entrada_cliente_en: ..., leido: false }).eq("id", conversacionId);`
ya existente, agregar:

```typescript
          const { data: conversacionActual } = await admin
            .from("whatsapp_conversaciones")
            .select("modo")
            .eq("id", conversacionId)
            .single();

          if (conversacionActual?.modo === "agente_ia") {
            await procesarTurnoBot(conversacionId);
          }
```

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Verificación manual**

Con `pnpm dev` y una conversación de prueba en `modo='humano'` (default), confirmar que sigue
funcionando igual que antes (sin llamar al bot). Cambiar manualmente esa fila a
`modo='agente_ia'` en Supabase, mandar un WhatsApp de prueba, confirmar en los logs de Vercel
(una vez desplegado) que se llamó al orquestador.

- [ ] **Step 4: Commit**

```bash
git add src/app/api/webhooks/whatsapp/route.ts
git commit -m "feat(agente-whatsapp): enganchar el bot en el webhook de WhatsApp"
```

---

### Task 13: UI — interruptor del bot + edición de mensajes

**Files:**
- Modify: `src/app/api/admin/whatsapp/conversaciones/[id]/route.ts`
- Modify: `src/components/admin/WhatsappHilo.tsx`

**Interfaces:**
- Produces: `PATCH /api/admin/whatsapp/conversaciones/[id]` acepta también `modo`.

- [ ] **Step 1: Extender el PATCH de la conversación**

```typescript
// src/app/api/admin/whatsapp/conversaciones/[id]/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z.object({
  asignado_a: z.string().uuid().nullable().optional(),
  modo: z.enum(["humano", "agente_ia"]).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar WhatsApp" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("whatsapp_conversaciones")
    .update(parsed.data)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Agregar el interruptor y la edición en `WhatsappHilo.tsx`**

Agregar estado y handlers junto a los ya existentes (después de `asignadoA`):

```typescript
  const [modo, setModo] = useState(conversacion.modo);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEditado, setTextoEditado] = useState("");

  async function handleToggleModo() {
    const nuevoModo = modo === "agente_ia" ? "humano" : "agente_ia";
    setModo(nuevoModo);
    try {
      await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modo: nuevoModo }),
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo cambiar el modo" });
    }
  }

  async function handleGuardarEdicion(mensajeId: string) {
    try {
      const res = await fetch(`/api/admin/whatsapp/mensajes/${mensajeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contenido: textoEditado }),
      });
      if (!res.ok) throw new Error();
      setEditandoId(null);
      sileo.success({ title: "Mensaje corregido" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar la corrección" });
    }
  }
```

Agregar el interruptor en el bloque de "Asignado a" (mismo `<div>` de cabecera):

```tsx
      <div className="bg-card rounded-xl border border-border p-4 flex items-center gap-3 flex-wrap">
        <span className="text-sm text-muted-foreground shrink-0">Asignado a</span>
        {/* Select existente de asignado_a, sin cambios */}

        <Button
          type="button"
          size="sm"
          variant={modo === "agente_ia" ? "default" : "outline"}
          onClick={handleToggleModo}
        >
          {modo === "agente_ia" ? "🤖 Bot activo" : "🙋 Tomaste el control"}
        </Button>
      </div>
```

Agregar edición inline en cada burbuja de mensaje saliente (dentro del `.map((m) => ...)`,
reemplazando el `<div>` de contenido para mensajes salientes):

```tsx
              {editandoId === m.id ? (
                <div className="flex flex-col gap-1.5 w-full">
                  <Textarea
                    rows={2}
                    value={textoEditado}
                    onChange={(e) => setTextoEditado(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleGuardarEdicion(m.id)}>Guardar</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditandoId(null)}>Cancelar</Button>
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2 text-sm group relative",
                    m.direccion === "saliente"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted text-foreground rounded-bl-sm"
                  )}
                >
                  {m.contenido ?? `[${m.tipo}]`}
                  {m.direccion === "saliente" && (
                    <button
                      type="button"
                      className="text-[10px] underline opacity-60 hover:opacity-100 block mt-1"
                      onClick={() => {
                        setEditandoId(m.id);
                        setTextoEditado(m.contenido ?? "");
                      }}
                    >
                      Editar
                    </button>
                  )}
                </div>
              )}
```

- [ ] **Step 3: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 4: Verificación manual**

Con `pnpm dev`, abrir una conversación en `/admin/whatsapp/[id]`, apretar el interruptor y
confirmar en Supabase que `modo` cambió. Editar un mensaje saliente y confirmar que el texto
se actualiza sin mandar nada nuevo por WhatsApp.

- [ ] **Step 5: Commit**

```bash
git add "src/app/api/admin/whatsapp/conversaciones/[id]/route.ts" src/components/admin/WhatsappHilo.tsx
git commit -m "feat(agente-whatsapp): interruptor de bot activo + edición de mensajes salientes"
```

---

### Task 14: Notificación de escalamiento en el bell de notificaciones

**Files:**
- Modify: `src/config/actividad-tipos.ts` (o el archivo equivalente que ya mapea tipos de
  actividad a etiqueta/ícono — confirmar nombre exacto al implementar, buscar donde vive el
  mapa usado por `ActividadTimeline.tsx`)

**Interfaces:**
- Produces: el tipo `whatsapp_bot_escalado` (ya insertado por `ejecutarEscalar`, Tarea 4)
  queda mapeado a una etiqueta legible en el timeline/notificaciones existentes.

- [ ] **Step 1: Agregar la entrada al mapa de tipos de actividad**

Buscar el archivo que mapea `tipo` de `actividades` a etiqueta/ícono (usado por
`ActividadTimeline.tsx` y por la campanita de notificaciones si ya existe) y agregar:

```typescript
  whatsapp_bot_escalado: {
    label: "Bot escaló a humano",
    icono: "MessageCircleWarning", // o el ícono equivalente ya usado en ese archivo
    color: "warning",
  },
```

(Adaptar la forma exacta del objeto al patrón real del archivo — este paso depende de la
convención ya establecida, revisar el archivo antes de escribir el diff exacto.)

- [ ] **Step 2: Verificar tipos**

Run: `pnpm exec tsc --noEmit`
Expected: sin errores nuevos.

- [ ] **Step 3: Verificación manual**

Forzar un escalamiento de prueba (mandar "quiero hablar con alguien" a una conversación en
`modo='agente_ia'`) y confirmar que aparece en el timeline de Actividad con la etiqueta nueva.

- [ ] **Step 4: Commit**

```bash
git add <archivo del mapa de tipos>
git commit -m "feat(agente-whatsapp): mostrar escalamiento del bot en el historial de actividad"
```

---

### Task 15: Verificación completa de punta a punta

**Files:**
- Modify: `CRM-PROGRESO.md`

**Interfaces:**
- Consumes: todo lo construido en las Tareas 1-14.
- Produces: nada — tarea de cierre.

- [ ] **Step 1: Requisitos antes de probar**

Confirmar que están cargadas en Vercel (producción): `NVIDIA_NIM_API_KEY`, `GROQ_API_KEY` (además
de las 4 de WhatsApp ya cargadas en la Fase 5a). Revisar que `src/config/agente-faqs.ts` tiene
contenido real de la empresa, no el genérico de la Tarea 3.

- [ ] **Step 2: Casos de prueba manual (con WhatsApp real, una conversación de prueba en `modo='agente_ia'`)**

1. Preguntar una FAQ ("¿cuánto cuesta un matrimonio?") → el bot responde con el contenido de
   `agente-faqs.ts`, sin pedir datos todavía.
2. Conversación completa de recopilación: dar los datos del evento uno a uno (o todos juntos en
   un mensaje largo) → confirmar que `bot_datos_recopilados` se va llenando en Supabase.
3. Al completar todos los campos, el bot pide consentimiento → responder "sí" → el bot crea la
   Solicitud → confirmar en `/admin/cotizaciones` que aparece con `origen='whatsapp'` y en
   `consentimientos` con `tipo='whatsapp_bot_consentimiento'`.
4. Escribir "quiero hablar con alguien" en cualquier punto → confirmar `modo='humano'` y que
   llega la notificación al equipo.
5. Mandar un audio de prueba → confirmar que se transcribe y el bot responde según el contenido.
6. Mandar una foto de prueba → confirmar que el bot la describe correctamente.
7. Mandar un video corto de prueba → confirmar que se extrae el fotograma y se describe.
8. Provocar 2 fallos seguidos (ej. quitar temporalmente `NVIDIA_NIM_API_KEY` en un entorno de
   prueba) → confirmar que escala a humano con el mensaje de disculpa, y que el contador se
   resetea después.
9. Con el bot activo, mandar un mensaje manual desde el panel → confirmar que `modo` cambia a
   `'humano'` solo.
10. Editar un mensaje del bot ya enviado desde el panel → confirmar que el historial se
    actualiza sin mandar nada nuevo por WhatsApp.

- [ ] **Step 3: Documentar en `CRM-PROGRESO.md`**

Agregar una entrada nueva siguiendo el formato de las entradas existentes, describiendo: qué se
construyó, qué se probó, y cualquier ajuste pendiente de contenido (FAQs reales) o de
proveedor (si NVIDIA NIM o Groq presentaron límites reales durante la prueba).

- [ ] **Step 4: Commit**

```bash
git add CRM-PROGRESO.md
git commit -m "docs: registrar el agente de IA de WhatsApp (Fase 5b) en CRM-PROGRESO"
```
