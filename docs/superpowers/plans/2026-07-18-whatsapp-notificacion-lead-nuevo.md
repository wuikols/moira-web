# WhatsApp — Notificación de lead nuevo al equipo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cuando se crea un lead nuevo vía `POST /api/cotizaciones`, notificar por WhatsApp a uno o más números del equipo, además del email que ya se manda.

**Architecture:** Extraer la llamada a la Graph API de WhatsApp (hoy duplicada en `mensajes/route.ts`) a una función reusable en `src/lib/whatsapp/enviar.ts`. Guardar los números destinatarios en la tabla singleton `configuracion_sitio` (columna nueva, array de texto). Enganchar el envío en el mismo bloque best-effort donde hoy se manda el email de leads, buscando la plantilla `notificacion_lead_nuevo` en la tabla `whatsapp_plantillas` ya existente.

**Tech Stack:** Next.js 15 App Router, TypeScript, Supabase (Postgres + JS client), WhatsApp Business Cloud API (Graph API v21.0), Zod.

## Global Constraints

- Todo envío de WhatsApp para esta feature es **best-effort**: nunca debe hacer fallar ni bloquear la respuesta de `POST /api/cotizaciones` (mismo patrón que el email con Resend en ese mismo archivo).
- El mensaje al equipo **siempre** usa una plantilla aprobada por Meta (`type: "template"`), nunca texto libre — no hay garantía de ventana de 24h abierta con el número del equipo.
- Sin tabla nueva para los destinatarios: se reusa `configuracion_sitio` (columna nueva `whatsapp_numeros_notificacion text[]`).
- Sin tabla nueva para la plantilla: se reusa `whatsapp_plantillas`, buscada por `nombre = 'notificacion_lead_nuevo'`.
- Repo sin test suite (`package.json` solo tiene `dev/build/start/lint`, sin Vitest/Playwright). No se instala ninguno para esta feature — verificación manual documentada en la Tarea 6.
- `enviarPlantillaWhatsapp` no debe lanzar excepciones — siempre devuelve `{ ok: true, ... } | { ok: false, error: string }` para que el caller decida qué hacer sin try/catch anidados innecesarios.

---

### Task 1: Migración SQL + tipo TypeScript

**Files:**
- Create: `supabase/migrations/<timestamp>_whatsapp_numeros_notificacion.sql` (usa el timestamp real del momento de creación, formato `YYYYMMDDHHmmss`)
- Modify: `src/types/index.ts:610-629` (interface `ConfiguracionSitio`)

**Interfaces:**
- Produces: campo `whatsapp_numeros_notificacion?: string[]` en el tipo `ConfiguracionSitio`, consumido por Task 4 (UI) y Task 5 (hook de envío).

- [ ] **Step 1: Crear la migración SQL**

Determinar el timestamp actual con `date +%Y%m%d%H%M%S` (o el formato que use el resto de `supabase/migrations/` — revisar un archivo existente en esa carpeta para copiar el formato exacto de nombre de archivo antes de crear el nuevo).

```sql
-- Agrega los números de WhatsApp del equipo que reciben notificación
-- automática cuando llega un lead nuevo desde el cotizador público.
ALTER TABLE configuracion_sitio
  ADD COLUMN IF NOT EXISTS whatsapp_numeros_notificacion TEXT[] NOT NULL DEFAULT '{}';
```

- [ ] **Step 2: Aplicar la migración**

Run: `pnpm dlx supabase db push` (o el comando que use el proyecto para aplicar migraciones — revisar `package.json` / `CRM-PROGRESO.md` por si hay un script específico antes de correr esto a ciegas).

Expected: la columna existe en Supabase. Verificar con:
```sql
select column_name from information_schema.columns
where table_name = 'configuracion_sitio' and column_name = 'whatsapp_numeros_notificacion';
```
Expected output: una fila con `whatsapp_numeros_notificacion`.

- [ ] **Step 3: Actualizar el tipo TypeScript**

En `src/types/index.ts`, dentro de `interface ConfiguracionSitio` (línea 610), agregar el campo nuevo junto a los demás:

```typescript
export interface ConfiguracionSitio {
  id: number;
  logo_claro_path?: string;
  logo_oscuro_path?: string;
  paleta_preset: string;
  paleta_custom?: { primary: string; secondary: string; accent: string } | null;
  nombre_comercial: string;
  razon_social?: string;
  rut?: string;
  direccion?: string;
  comuna?: string;
  telefono?: string;
  email_contacto?: string;
  redes_sociales: RedesSociales;
  representantes_legales: RepresentanteLegal[];
  cuentas_bancarias: CuentaBancaria[];
  max_eventos_por_dia: number;
  horario_atencion: HorarioAtencion;
  whatsapp_numeros_notificacion: string[];
  updated_at: string;
}
```

- [ ] **Step 4: Verificar tipos**

Run: `pnpm build`
Expected: build pasa sin errores de TypeScript relacionados a `ConfiguracionSitio` (puede haber otros errores preexistentes no relacionados — solo confirmar que no aparece ninguno nuevo mencionando `whatsapp_numeros_notificacion` o `ConfiguracionSitio`).

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations src/types/index.ts
git commit -m "feat(whatsapp): agregar columna whatsapp_numeros_notificacion a configuracion_sitio"
```

---

### Task 2: `src/lib/whatsapp/enviar.ts` — función reusable de envío

**Files:**
- Create: `src/lib/whatsapp/enviar.ts`

**Interfaces:**
- Consumes: `process.env.WHATSAPP_ACCESS_TOKEN`, `process.env.WHATSAPP_PHONE_NUMBER_ID`.
- Produces:
  ```typescript
  export type ResultadoEnvioWhatsapp =
    | { ok: true; waMessageId?: string }
    | { ok: false; error: string };

  export async function enviarPlantillaWhatsapp(
    telefono: string,
    nombrePlantilla: string,
    idiomaPlantilla: string,
    variables: string[]
  ): Promise<ResultadoEnvioWhatsapp>
  ```
  Consumido por Task 3 (refactor de `mensajes/route.ts`) y Task 4 (hook de notificación de lead nuevo).

- [ ] **Step 1: Escribir la implementación**

```typescript
// src/lib/whatsapp/enviar.ts
const GRAPH_API_VERSION = "v21.0";

export type ResultadoEnvioWhatsapp =
  | { ok: true; waMessageId?: string }
  | { ok: false; error: string };

/**
 * Manda un mensaje de WhatsApp usando una plantilla pre-aprobada por Meta.
 * Nunca lanza excepciones: cualquier fallo (credenciales faltantes, error
 * de red, rechazo de la API) se devuelve como { ok: false, error }.
 */
export async function enviarPlantillaWhatsapp(
  telefono: string,
  nombrePlantilla: string,
  idiomaPlantilla: string,
  variables: string[]
): Promise<ResultadoEnvioWhatsapp> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      error: "Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno",
    };
  }

  const metaBody = {
    messaging_product: "whatsapp",
    to: telefono,
    type: "template",
    template: {
      name: nombrePlantilla,
      language: { code: idiomaPlantilla },
      ...(variables.length
        ? {
            components: [
              {
                type: "body",
                parameters: variables.map((texto) => ({ type: "text", text: texto })),
              },
            ],
          }
        : {}),
    },
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(metaBody),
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

- [ ] **Step 2: Verificar tipos**

Run: `pnpm build`
Expected: sin errores nuevos en `src/lib/whatsapp/enviar.ts`.

- [ ] **Step 3: Commit**

```bash
git add src/lib/whatsapp/enviar.ts
git commit -m "feat(whatsapp): extraer envío de plantillas a función reusable"
```

---

### Task 3: Refactorizar `mensajes/route.ts` para usar la función nueva

**Files:**
- Modify: `src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`

**Interfaces:**
- Consumes: `enviarPlantillaWhatsapp` de Task 2.
- Produces: mismo comportamiento externo que antes (endpoint idéntico desde afuera) — esto es un refactor puro, sin cambios de comportamiento.

- [ ] **Step 1: Reemplazar el bloque de envío por plantilla**

En `src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts`, el archivo completo queda así (cambios: import nuevo arriba, y el bloque `else` que arma `metaBody` para plantillas + el bloque `try { fetch(...) }` se reemplazan por una llamada a `enviarPlantillaWhatsapp`):

```typescript
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { enviarPlantillaWhatsapp } from "@/lib/whatsapp/enviar";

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

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId) {
      console.error("Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno");
      return NextResponse.json(
        { error: "WhatsApp no está configurado todavía. Contacta al administrador técnico." },
        { status: 500 }
      );
    }

    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: conversacion.telefono_cliente,
            type: "text",
            text: { body: parsed.data.contenido },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        console.error("Error de la API de WhatsApp:", data);
        return NextResponse.json(
          { error: data?.error?.message ?? "No se pudo enviar el mensaje" },
          { status: 502 }
        );
      }
      waMessageId = data?.messages?.[0]?.id;
    } catch (err) {
      console.error("Error llamando a la API de WhatsApp:", err);
      return NextResponse.json({ error: "No se pudo enviar el mensaje" }, { status: 502 });
    }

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

  return NextResponse.json({ success: true });
}
```

Nota: la rama de texto libre (`"contenido" in parsed.data`) se deja intacta (no usa plantilla, no aplica `enviarPlantillaWhatsapp`) — solo se refactorizó la rama de plantilla.

- [ ] **Step 2: Verificar que compila**

Run: `pnpm build`
Expected: sin errores nuevos.

- [ ] **Step 3: Verificación manual de regresión**

Con el servidor en `pnpm dev`, entrar a `/admin/whatsapp`, abrir una conversación existente que tenga `ultima_entrada_cliente_en` dentro de las últimas 24h (o crear una de prueba insertando un registro en `whatsapp_conversaciones` con esa fecha reciente), y mandar un mensaje de texto libre.
Expected: se guarda igual que antes del refactor (esta rama no cambió, pero confirma que el archivo sigue funcionando tras la edición).

Si hay una plantilla ya cargada en `whatsapp_plantillas`, probar también el envío por plantilla desde esa misma pantalla.
Expected: mismo comportamiento que antes — mensaje enviado y guardado, o error 502 con el mensaje de la API si las credenciales de prueba no alcanzan.

- [ ] **Step 4: Commit**

```bash
git add "src/app/api/admin/whatsapp/conversaciones/[id]/mensajes/route.ts"
git commit -m "refactor(whatsapp): usar enviarPlantillaWhatsapp en el envío manual del inbox"
```

---

### Task 4: Hook de notificación en `POST /api/cotizaciones`

**Files:**
- Create: `src/lib/whatsapp/notificacionLead.ts`
- Modify: `src/app/api/cotizaciones/route.ts`

**Interfaces:**
- Consumes: `enviarPlantillaWhatsapp` de Task 2, `getConfiguracionSitio` de `src/lib/config-sitio.ts`, `TIPO_EVENTO_LABEL` de `src/config/campos-solicitud.ts`, `formatDate` de `src/lib/utils.ts`.
- Produces:
  ```typescript
  export function construirVariablesNotificacion(datos: {
    nombre_cliente: string;
    tipo_evento: string;
    fecha_evento: string;
    telefono: string;
  }): string[]

  export async function notificarLeadNuevoPorWhatsapp(admin: SupabaseClient, datos: {
    nombre_cliente: string;
    tipo_evento: string;
    fecha_evento: string;
    telefono: string;
  }): Promise<void>
  ```
  Consumido por `POST /api/cotizaciones`.

- [ ] **Step 1: Escribir `construirVariablesNotificacion` y `notificarLeadNuevoPorWhatsapp`**

```typescript
// src/lib/whatsapp/notificacionLead.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import { enviarPlantillaWhatsapp } from "@/lib/whatsapp/enviar";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import { TIPO_EVENTO_LABEL, type EventoTipo } from "@/config/campos-solicitud";
import { formatDate } from "@/lib/utils";

const NOMBRE_PLANTILLA = "notificacion_lead_nuevo";
const IDIOMA_PLANTILLA = "es";

export interface DatosLeadNotificacion {
  nombre_cliente: string;
  tipo_evento: string;
  fecha_evento: string;
  telefono: string;
}

/**
 * Arma el array de variables en el orden exacto que espera la plantilla
 * `notificacion_lead_nuevo` aprobada en Meta: {{1}} nombre, {{2}} tipo de
 * evento, {{3}} fecha, {{4}} teléfono. Función pura — sin I/O.
 */
export function construirVariablesNotificacion(datos: DatosLeadNotificacion): string[] {
  const tipoEventoLabel = TIPO_EVENTO_LABEL[datos.tipo_evento as EventoTipo] ?? datos.tipo_evento;
  return [datos.nombre_cliente, tipoEventoLabel, formatDate(datos.fecha_evento), datos.telefono];
}

/**
 * Notifica por WhatsApp a los números del equipo configurados en
 * Ajustes → Empresa y sitio. Best-effort: nunca lanza, cualquier fallo
 * queda solo logueado — nunca debe hacer fallar la creación del lead.
 */
export async function notificarLeadNuevoPorWhatsapp(
  admin: SupabaseClient,
  datos: DatosLeadNotificacion
): Promise<void> {
  const config = await getConfiguracionSitio();
  const numeros = config?.whatsapp_numeros_notificacion ?? [];
  if (numeros.length === 0) return;

  const { data: plantilla, error } = await admin
    .from("whatsapp_plantillas")
    .select("idioma")
    .eq("nombre", NOMBRE_PLANTILLA)
    .maybeSingle();

  if (error) {
    console.error("Error buscando plantilla de notificación de lead:", error);
    return;
  }
  if (!plantilla) {
    console.warn(
      `Plantilla "${NOMBRE_PLANTILLA}" no encontrada — probablemente aún no aprobada en Meta. Se omite la notificación de WhatsApp.`
    );
    return;
  }

  const variables = construirVariablesNotificacion(datos);

  for (const numero of numeros) {
    const resultado = await enviarPlantillaWhatsapp(
      numero,
      NOMBRE_PLANTILLA,
      plantilla.idioma ?? IDIOMA_PLANTILLA,
      variables
    );
    if (!resultado.ok) {
      console.error(`WhatsApp: no se pudo notificar lead nuevo a ${numero}:`, resultado.error);
    }
  }
}
```

- [ ] **Step 2: Enganchar el hook en `POST /api/cotizaciones`**

En `src/app/api/cotizaciones/route.ts`, agregar el import arriba junto a los demás:

```typescript
import { notificarLeadNuevoPorWhatsapp } from "@/lib/whatsapp/notificacionLead";
```

Luego, dentro del bloque `try` donde hoy se manda el email al equipo (el bloque que empieza con `const resend = new Resend(...)`, ver `src/app/api/cotizaciones/route.ts` alrededor de la línea 135), agregar la llamada al final de ese mismo `try`, antes del `catch` — sin await bloqueante adicional fuera del try porque ya está dentro del bloque best-effort existente:

```typescript
  // Enviar email al equipo y confirmación al cliente (best-effort: si falla,
  // la solicitud ya quedó guardada en el CRM, así que no se revierte nada).
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const equipo = process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl";

    // ... código existente de envío de emails, sin cambios ...

    await notificarLeadNuevoPorWhatsapp(admin, {
      nombre_cliente: data.nombre_cliente,
      tipo_evento: data.tipo_evento,
      fecha_evento: data.fecha_evento,
      telefono: data.telefono,
    });
  } catch (err) {
    console.error("Error enviando notificaciones:", err);
  }
```

Confirmar antes de editar que el `catch` que envuelve el envío de emails ya existe tal cual — si el código real difiere (por ejemplo si el envío de WhatsApp app debe ir en su propio try/catch separado del de Resend para que un fallo de uno no cancele el otro), separarlos en dos bloques `try/catch` independientes en vez de anidar la llamada dentro del mismo try del email — leer el archivo actual antes de aplicar el diff para decidir esto con el código real a la vista.

- [ ] **Step 3: Verificar tipos**

Run: `pnpm build`
Expected: sin errores nuevos.

- [ ] **Step 4: Commit**

```bash
git add src/lib/whatsapp/notificacionLead.ts src/app/api/cotizaciones/route.ts
git commit -m "feat(whatsapp): notificar al equipo por WhatsApp cuando llega un lead nuevo"
```

---

### Task 5: UI de configuración — números de notificación

**Files:**
- Modify: `src/components/admin/ConfiguracionSitioManager.tsx`
- Modify: `src/app/api/admin/configuracion/route.ts`

**Interfaces:**
- Consumes: `isValidTelefonoCL`, `formatTelefonoCL` de `src/lib/utils.ts` (ya usados en el mismo archivo para el campo `telefono` de empresa).
- Produces: nada consumido por otras tareas — es la última pieza de la cadena (UI que escribe en la columna de Task 1).

- [ ] **Step 1: Agregar estado y handlers en `ConfiguracionSitioManager.tsx`**

Junto a los demás `useState` de arrays (cerca de la declaración de `representantes`, línea ~82-93), agregar:

```typescript
  // Números de WhatsApp que reciben notificación de lead nuevo
  const [numerosWhatsapp, setNumerosWhatsapp] = useState<string[]>(
    config.whatsapp_numeros_notificacion?.length ? config.whatsapp_numeros_notificacion : [""]
  );

  function agregarNumeroWhatsapp() {
    setNumerosWhatsapp((prev) => [...prev, ""]);
  }

  function quitarNumeroWhatsapp(idx: number) {
    setNumerosWhatsapp((prev) => prev.filter((_, i) => i !== idx));
  }

  function actualizarNumeroWhatsapp(idx: number, valor: string) {
    setNumerosWhatsapp((prev) => prev.map((n, i) => (i === idx ? valor : n)));
  }
```

- [ ] **Step 2: Agregar la sección de UI**

Después de la sección `{/* ============ REPRESENTANTES LEGALES ============ */}` (después de su `</section>` de cierre, buscar dónde termina ese bloque tras la línea 493 leída antes), agregar una sección nueva con el mismo patrón visual:

```tsx
      {/* ============ NOTIFICACIONES WHATSAPP ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Notificaciones de WhatsApp</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Números del equipo que reciben un WhatsApp automático cuando llega un lead nuevo
              desde el cotizador. Requiere que la plantilla &quot;notificacion_lead_nuevo&quot;
              esté aprobada en Meta Business Manager.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={agregarNumeroWhatsapp} className="gap-1.5 shrink-0">
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          {numerosWhatsapp.map((numero, idx) => {
            const valido = !numero || isValidTelefonoCL(numero);
            return (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1 flex flex-col gap-1.5">
                  <Input
                    placeholder="+56 9 1234 5678"
                    value={numero}
                    onChange={(e) => actualizarNumeroWhatsapp(idx, formatTelefonoCL(e.target.value))}
                    aria-invalid={!valido}
                  />
                  {!valido && (
                    <span className="text-xs text-destructive">Teléfono inválido.</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => quitarNumeroWhatsapp(idx)}
                  title="Quitar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      </section>
```

- [ ] **Step 3: Incluir el campo en el submit**

En el `handleGuardar` (mismo bloque leído antes, alrededor de la línea 172-191), agregar la validación y el campo al body del `PATCH`:

```typescript
    const numerosWhatsappValidos = numerosWhatsapp.map((n) => n.trim()).filter(Boolean);
    if (numerosWhatsappValidos.some((n) => !isValidTelefonoCL(n))) {
      sileo.error({ title: "Alguno de los números de WhatsApp no es válido" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/admin/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paleta_preset: preset,
          paleta_custom: usarCustom ? custom : null,
          nombre_comercial: nombreComercial,
          razon_social: razonSocial || undefined,
          rut: rut || undefined,
          direccion,
          comuna,
          telefono,
          email_contacto: email,
          redes_sociales: redes,
          representantes_legales: representantesValidos,
          cuentas_bancarias: cuentasValidas,
          whatsapp_numeros_notificacion: numerosWhatsappValidos,
        }),
      });
```

- [ ] **Step 4: Aceptar el campo nuevo en el schema del PATCH**

En `src/app/api/admin/configuracion/route.ts`, agregar al `configSchema` (junto a los demás campos opcionales, después de `horario_atencion`):

```typescript
  whatsapp_numeros_notificacion: z
    .array(z.string().trim().refine((v) => isValidTelefonoCL(v), "Teléfono de WhatsApp inválido"))
    .optional(),
```

El import de `isValidTelefonoCL` ya existe en ese archivo (línea 8), no hay que agregarlo de nuevo.

- [ ] **Step 5: Verificar tipos**

Run: `pnpm build`
Expected: sin errores nuevos.

- [ ] **Step 6: Verificación manual**

Con `pnpm dev` corriendo, ir a `/admin/configuracion/sitio`, agregar un número de WhatsApp válido en la sección nueva, guardar.
Expected: toast de éxito, y al recargar la página el número sigue ahí (confirma que se guardó en Supabase y que `getConfiguracionSitio` lo está leyendo).

Probar también guardar un número con formato inválido.
Expected: error de validación, no se guarda.

- [ ] **Step 7: Commit**

```bash
git add src/components/admin/ConfiguracionSitioManager.tsx src/app/api/admin/configuracion/route.ts
git commit -m "feat(whatsapp): UI para configurar números de notificación de lead nuevo"
```

---

### Task 6: Verificación end-to-end + documentación

**Files:**
- Modify: `CRM-PROGRESO.md`

**Interfaces:**
- Consumes: todo lo construido en Tasks 1-5.
- Produces: nada — tarea de cierre.

- [ ] **Step 1: Verificación manual completa**

Con `pnpm dev` corriendo y el número de WhatsApp de prueba configurado en `.env.local` (`WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, ya cargados):

1. Ir a `/admin/configuracion/sitio`, cargar el número de WhatsApp del equipo (formato `+56 9 XXXX XXXX`), guardar.
2. **Si la plantilla `notificacion_lead_nuevo` aún NO está aprobada en Meta** (esperado en la primera pasada): no habrá fila en `whatsapp_plantillas` con ese nombre. Ir a `/cotizar`, completar y enviar el formulario con datos de prueba. En la consola del servidor (`pnpm dev`) debe aparecer el warning: `Plantilla "notificacion_lead_nuevo" no encontrada...`. El lead debe quedar guardado igual en `/admin/cotizaciones` y el email al equipo debe seguir llegando.
3. **Si la plantilla ya fue aprobada por Meta**: insertar manualmente la fila en `whatsapp_plantillas` (`nombre = 'notificacion_lead_nuevo'`, `idioma = 'es'`, `cuerpo` = el texto exacto aprobado). Repetir el envío del cotizador. Expected: llega el WhatsApp al número configurado con los 4 datos del lead interpolados correctamente.
4. Confirmar en ambos casos que la respuesta del cotizador al usuario final (pantalla de éxito) no se ve afectada por el resultado de WhatsApp.

- [ ] **Step 2: Documentar en `CRM-PROGRESO.md`**

Agregar una entrada nueva siguiendo el estilo de las entradas existentes de ese archivo (buscar el formato de las entradas fechadas ya presentes, como la de `2026-07-04`, y replicar esa estructura), describiendo: qué se construyó, que la plantilla de Meta sigue pendiente de aprobación (si aplica), y los pasos manuales que quedan pendientes para el cliente (crear/aprobar la plantilla en Meta Business Manager con el texto exacto documentado en el spec).

- [ ] **Step 3: Commit**

```bash
git add CRM-PROGRESO.md
git commit -m "docs: registrar notificación de lead nuevo por WhatsApp en CRM-PROGRESO"
```
