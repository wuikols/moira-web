# Plan técnico — Copia de PDF al cliente (Cotización/Contrato) + fix de caché + mejoras al formulario de firma

**Estado:** Planificación (sin construir). Generado por el agente de arquitectura antes de tocar código.
**Fecha:** 2026-07-11
**Alcance:** (A) el cliente no recibe copia del PDF con respaldo de firma al aprobar una Cotización o
firmar un Contrato, y el sello "Firma verificada digitalmente" a veces no aparece cuando el cliente
descarga el PDF por su cuenta; (B) mejoras al formulario de firma del Contrato
(`ContratoRutForm.tsx`): autocompletado opcional de Nombre por RUT, y Google Places Autocomplete para
Dirección.

Este documento asume que quien lo retome ya leyó `CLAUDE.md`. Todas las decisiones de producto listadas
en el encargo ya están cerradas con el cliente — este plan no las vuelve a cuestionar, solo diseña cómo
implementarlas, y solo señala como "riesgo a confirmar" lo que genuinamente no estaba cubierto por el
encargo.

---

## 0. Hallazgos de la investigación de código (antes de diseñar)

### 0.1 La Ficha Técnica del Evento (Anexo A) ya está construida — el contexto cambió desde `PLAN-ficha-tecnica-evento.md`

Ese plan describía un hallazgo legal (Anexo A referenciado pero inexistente). Al revisar el código real
hoy, **ya está resuelto**: `contratos.ficha_tecnica_id` existe, `POST /api/admin/contratos` exige una
Ficha Técnica con ítems antes de generar el contrato (bloquea con 409 si falta), y tanto
`src/app/api/contrato/[token]/rut/route.ts` como `src/app/api/pdf/contrato/token/[token]/route.ts` y
`src/components/admin/ContratoPDF.tsx` ya leen `ficha_tecnica_items` (no `propuesta_items`) para el
Anexo A. Esto no cambia nada de lo pedido acá, pero es importante para no diseñar sobre supuestos
viejos: el HTML que el cliente firma y el PDF de Contrato ya están alineados en su fuente de ítems.

### 0.2 El PDF ya se genera igual para admin y para el cliente — el bug no está en el PDF, está en cuándo se lee

`src/app/api/pdf/propuesta/token/[token]/route.ts` y `src/app/api/pdf/contrato/token/[token]/route.ts`
(las rutas públicas por token) hacen exactamente la misma consulta y el mismo `renderToBuffer()` que
usaría el equipo desde el panel — no hay dos code paths distintos para "admin ve el sello" vs "cliente
no lo ve". El sello de aprobación en `PropuestaPDF.tsx` (bloque `aceptacion`, líneas 128-131) depende
solo de `propuesta.estado === "aprobada" && propuesta.decidida_en`, leído fresco de la tabla en cada
render. Lo mismo el sello "Firma verificada digitalmente" en `ContratoPDF.tsx` (línea 578):
`contrato.hash_documento && contrato.estado === "firmado"`. **Si el sello no aparece, es porque la
página/ruta le sirvió al navegador una respuesta vieja (de antes de aprobar/firmar), no porque falte
lógica de sello.** Esto confirma que hay que mirar el cacheo de Next.js, no el componente PDF.

### 0.3 Confirmado con evidencia: Full Route Cache es la causa raíz para las 2 páginas públicas; los 2 GET de PDF tienen un riesgo relacionado pero distinto

Se revisaron los 4 archivos señalados en el encargo:

| Archivo | Tipo | ¿Usa función dinámica (`cookies()`/`headers()`)? | `revalidate`/`dynamic` explícito hoy |
|---|---|---|---|
| `src/app/propuesta/[token]/page.tsx` | Server Component (page) | No — usa `createAdminClient()`, sin `cookies()` | Ninguno |
| `src/app/contrato/[token]/page.tsx` | Server Component (page) | No — igual, `createAdminClient()` | Ninguno |
| `src/app/api/pdf/propuesta/token/[token]/route.ts` | Route Handler (GET) | No | Ninguno |
| `src/app/api/pdf/contrato/token/[token]/route.ts` | Route Handler (GET) | No | Ninguno |

**Para las 2 páginas (`page.tsx`), la causa raíz se confirma sin ambigüedad.** Next.js decide si una
página con segmento dinámico (`[token]`) sin `generateStaticParams()` se sirve estática o dinámica en
función de si usa una "función dinámica" (`cookies()`, `headers()`, `searchParams` síncrono,
`connection()`, etc.). Ninguna de las dos la usa — ambas solo hacen una consulta a Supabase con la
service-role key. Next entonces puede tratar la ruta como candidata a **Full Route Cache**: la primera
vez que se visita `/propuesta/<token-X>`, genera y cachea esa respuesta (HTML + RSC payload)
indefinidamente (`revalidate` por defecto es `false`, es decir, para siempre) **por ese valor exacto de
`token`**, y la sirve cacheada en visitas futuras al mismo link — incluso después de que el cliente
apruebe o firme. Esto coincide exactamente con el síntoma reportado: el cliente entra al link una
primera vez (antes de decidir), Next cachea esa versión "aún no decidida"/"aún no firmada", y aunque
el cliente vuelva a entrar después de aprobar/firmar, puede seguir viendo (o descargando, ver 0.4) la
versión vieja.

Como contraste y precedente ya usado en el propio proyecto: **todas** las páginas del panel admin
(`src/app/admin/(protected)/**/page.tsx`, 15 archivos, confirmado por grep) declaran explícitamente
`export const revalidate = 0`, **a pesar de que ya son dinámicas por otra vía** (`createClient()` con
`cookies()` en la Server Component, que ya las fuerza a renderizado dinámico). Es decir: el propio
proyecto ya tiene el hábito de declarar `revalidate = 0` como defensa explícita en profundidad, no
solo confiar en que una función dinámica implícita baste. Las 2 páginas públicas de token son
precisamente el caso en que **no hay ninguna función dinámica implícita** — así que les falta el único
mecanismo que las protegería, y es exactamente el mismo mecanismo (`revalidate = 0`) que el resto del
proyecto ya usa en todos lados menos acá. **Recomendación: usar `export const revalidate = 0` en las 2
páginas, por consistencia con el patrón ya establecido en el proyecto** (en vez de
`export const dynamic = "force-dynamic"`, que es equivalente en efecto pero no es lo que este proyecto
usa en ningún otro `page.tsx`).

**Para los 2 GET de PDF (`route.ts`), el diagnóstico tiene un matiz que hay que documentar con
precisión:** Next.js 15 cambió el valor por defecto de cacheo de los Route Handlers `GET` — antes de
Next 15 se cacheaban estáticamente por defecto (mismo problema que las páginas); **desde Next 15, los
Route Handlers `GET` son dinámicos (no cacheados) por defecto**, salvo que se declare explícitamente
`export const dynamic = "force-static"`. Este proyecto corre `next: 16.2.9` (confirmado en
`package.json`), es decir, ya hereda ese default nuevo — por lo que, en teoría, estas 2 rutas **ya
deberían** re-ejecutarse en cada request y no ser la causa del bug por sí solas bajo el comportamiento
documentado de Next 16.

Dicho esto, **no se recomienda confiar en ese default implícito sin blindarlo explícitamente**, por
tres razones concretas de este proyecto, no genéricas:
1. El único precedente real de Route Handler en el repo que declara cacheo explícito
   (`src/app/api/dev/email-preview/route.ts`) usa `export const dynamic = "force-dynamic"` — es decir,
   cuando alguien en este proyecto sí necesitó blindar un Route Handler, no confió en el default.
2. Vercel aplica su propia capa de CDN/Edge Cache sobre las respuestas HTTP salientes según los headers
   `Cache-Control` que Next genera; hoy estas 2 rutas no fijan ningún `Cache-Control` propio (solo
   `Content-Type` y `Content-Disposition`), así que quedan a merced de lo que Next decida por defecto
   en cada versión — un valor que ya cambió una vez entre majors y podría volver a cambiar.
3. Es una respuesta con datos personales y con valor probatorio (PDF con sello de firma) servida por
   URL pública sin autenticación — el costo de blindarla explícitamente es una línea de código; el
   costo de no hacerlo y que algo la cachee (CDN, proxy corporativo del cliente, extensión del
   navegador) es servir un documento desactualizado sin que nadie lo note.

**Recomendación para los 2 GET de PDF:** agregar `export const dynamic = "force-dynamic"` (mismo
patrón que el único precedente de Route Handler ya existente en el repo) **y además** fijar
`"Cache-Control": "no-store"` en los headers de la `NextResponse` de ambas rutas — así queda protegido
en las 3 capas (Full Route Cache de Next, Data Cache de Next, y cualquier caché HTTP intermedio),
independiente de qué default tenga la versión de Next que se use en el futuro.

### 0.4 Corolario importante: el fix de caché es necesario pero no es lo único que soluciona el síntoma del sello

Aun con el fix de 0.3 aplicado, el cliente solo ve el sello si **vuelve a entrar al link o descarga el
PDF después de decidir/firmar** — el fix de caché resuelve que esa segunda visita muestre datos
frescos, pero no le manda nada de forma proactiva. Ese es exactamente el problema central de la Parte
A: la solución completa es (a) arreglar el caché para que cualquier visita posterior muestre lo
correcto, **y** (b) mandarle una copia por correo en el momento exacto en que aprueba/firma, para que
no dependa de que vuelva a entrar al link. Ambas partes son necesarias — una sin la otra deja el
problema a medias.

### 0.5 Idempotencia: no hace falta ninguna columna nueva para evitar reenvíos duplicados

Confirmado en el código real:
- `POST /api/propuestas/[token]/decidir` (líneas 50-55): si `propuesta.estado` ya es `"aprobada"` o
  `"rechazada"`, responde `409` **antes** de tocar la tabla. Es decir, el `.update()` a `"aprobada"`
  solo se ejecuta una vez por propuesta — sea cual sea el mecanismo de envío de correo que se agregue,
  si se dispara únicamente dentro de esa rama de éxito (después del `.update()`, gateado por
  `decision === "aprobar"`), ya es imposible que se dispare dos veces por la misma propuesta a través
  de este endpoint.
- `POST /api/contrato/[token]/otp/verificar-y-firmar` (línea 50-52): si `contrato.estado === "firmado"`,
  responde `409` antes de nada. Mismo razonamiento: el envío de correo se ata al bloque que sigue al
  `.update({ estado: "firmado" })` exitoso (líneas 130-138), que solo puede ejecutarse una vez por
  contrato a través de este endpoint.

**No se necesita agregar ninguna columna tipo `copia_enviada_en` ni `copia_enviada`.** El único
escenario no cubierto por esta idempotencia es una condición de carrera con dos requests concurrentes
llegando antes de que el primer `.update()` confirme — un riesgo preexistente del propio endpoint (no
introducido por este cambio) y de probabilidad marginal para un link personal que un solo cliente usa
una vez; no se recomienda resolverlo en este trabajo (ver riesgo 9.4 si se quiere blindar más adelante
con un `.update().eq("estado", "enviada")` atómico en vez de "leer, luego actualizar").

---

## 1. Diseño del envío de correo con copia del PDF

### 1.1 Extraer el render de PDF a un helper compartido (para no duplicar lógica)

Hoy la lógica de "buscar por token → armar props → `renderToBuffer(createElement(PDF, props))`" vive
**solo** dentro de los 2 Route Handlers de descarga. Hay que extraerla para que la puedan llamar tanto
esos 2 Route Handlers (sin cambiar su comportamiento) como el nuevo código de envío de correo (que
necesita el mismo `Buffer`, no una `NextResponse`).

**Archivos nuevos:**

`src/lib/pdf/render-propuesta.ts`
```ts
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import PropuestaPDF from "@/components/admin/PropuestaPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { Propuesta, PropuestaItem } from "@/types";

export type PropuestaPdfResult = {
  buffer: Buffer;
  filename: string;
  propuesta: Propuesta;
  cotizacion: { nombre_cliente: string; nombre_pareja?: string; tipo_evento: string; fecha_evento: string; email?: string; /* ...resto igual que hoy */ };
} | null;

// Misma consulta y mismo armado de props que hoy vive en
// src/app/api/pdf/propuesta/token/[token]/route.ts — se mueve tal cual, sin
// cambiar ningún campo seleccionado, para no alterar el PDF ya validado.
export async function renderPropuestaPdfBuffer(
  admin: SupabaseClient,
  token: string
): Promise<PropuestaPdfResult> {
  const { data: propuesta, error } = await admin
    .from("propuestas")
    .select(
      "*, propuesta_items(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento, email, telefono, clientes(nombre, razon_social, rut, direccion)), ejecutivo:usuarios_crm(nombre_completo, cargo, email, celular, telefono_whatsapp)"
    )
    .eq("token", token)
    .single();

  if (error || !propuesta) return null;

  const { cotizaciones: cotizacion, propuesta_items, ejecutivo, ...propuestaData } = propuesta as any;
  const folio = await calcularFolioSecuencial(admin, "propuestas", propuestaData.created_at);

  const buffer = await renderToBuffer(
    createElement(PropuestaPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined,
      propuesta: propuestaData,
      items: propuesta_items,
      cotizacion,
      ejecutivo: ejecutivo ?? undefined,
      folio,
    }) as any
  );

  return {
    buffer,
    filename: `propuesta-v${propuestaData.numero_version}.pdf`,
    propuesta: propuestaData,
    cotizacion,
  };
}
```

`src/lib/pdf/render-contrato.ts` — mismo patrón, moviendo tal cual la lógica hoy en
`src/app/api/pdf/contrato/token/[token]/route.ts` (incluyendo el `select` a `ficha_tecnica_items` vía
`contratoData.ficha_tecnica_id` y la consulta a `clientes` para RUT/dirección/teléfono/representante),
devolviendo `{ buffer, filename: \`contrato-v${numero_version}.pdf\`, contrato, cotizacion }`.

**Cambios en los 2 Route Handlers existentes:** quedan reducidos a llamar el helper y envolver el
resultado en `NextResponse` — mismo comportamiento observable, cero lógica de negocio duplicada:

```ts
// src/app/api/pdf/propuesta/token/[token]/route.ts (después del refactor)
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;
  const admin = createAdminClient();
  const result = await renderPropuestaPdfBuffer(admin, token);
  if (!result) return new NextResponse("No encontrado", { status: 404 });

  return new NextResponse(new Uint8Array(result.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
```

Este refactor es la base tanto del fix de caché (§0.3) como del envío de correo (§1.2) — un solo
cambio resuelve la duplicación que pedía el encargo ("investiga cómo renderizar ese PDF a un Buffer
reutilizando el mismo componente... para no duplicar lógica").

### 1.2 Helper de envío de correo con adjunto (Resend)

**Investigación de la API de adjuntos de Resend (SDK Node, `resend": "^6.16.0"`, ya en
`package.json`):**

```ts
await resend.emails.send({
  from,
  to,
  subject,
  html,
  attachments: [
    {
      filename: "contrato-v1.pdf",
      content: buffer, // Buffer de Node — el SDK acepta Buffer directo, NO hace falta pasar a base64
      // content_type es opcional: Resend lo infiere de la extensión en `filename`
    },
  ],
});
```

Confirmado: `content` acepta `Buffer | string` (si es string, debe ser Base64) — como
`renderToBuffer()` de `@react-pdf/renderer` ya devuelve un `Buffer` de Node, se pasa tal cual, sin
conversión. Límite documentado por Resend: 40MB por correo tras la codificación Base64 interna que
hace el propio servicio — muy por encima de cualquier PDF de este sistema (unas pocas páginas A4 con
texto y un logo).

**Archivo nuevo: `src/lib/crm/contacto-ejecutivo.ts`** (resuelve a quién mostrar como contacto del
"próximos pasos", con fallback):

```ts
import type { SupabaseClient } from "@supabase/supabase-js";

export type ContactoEjecutivo = {
  nombre: string;
  email: string;
  telefono?: string; // celular o telefono_whatsapp, el que exista
};

const EQUIPO_FALLBACK: ContactoEjecutivo = {
  nombre: "Equipo Moiras Producciones",
  email: process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl",
  telefono: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
};

// asignado_a vive en `cotizaciones.asignado_a` (uuid -> usuarios_crm.id, ver
// src/types/index.ts). Si no hay asignado, o el usuario no existe/está
// inactivo, degrada al contacto genérico del equipo — nunca bloquea el envío
// del correo principal por esto.
export async function resolverContactoEjecutivo(
  admin: SupabaseClient,
  asignadoA?: string | null
): Promise<ContactoEjecutivo> {
  if (!asignadoA) return EQUIPO_FALLBACK;

  const { data } = await admin
    .from("usuarios_crm")
    .select("nombre_completo, email, celular, telefono_whatsapp, activo")
    .eq("id", asignadoA)
    .maybeSingle();

  if (!data || !data.activo || !data.email) return EQUIPO_FALLBACK;

  return {
    nombre: data.nombre_completo,
    email: data.email,
    telefono: data.celular || data.telefono_whatsapp || EQUIPO_FALLBACK.telefono,
  };
}
```

**Archivo nuevo: `src/lib/email/enviar-copia-documento.ts`** (helper genérico reutilizado por los 2
call sites — esta es la pieza central que pedía el encargo: "una función helper reutilizable, ya que se
necesita en 2 lugares distintos con PDFs distintos"):

```ts
import { Resend } from "resend";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";
import type { ContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";

export async function enviarCopiaDocumentoPDF({
  to,
  subject,
  tituloEmail,
  preheader,
  mensajeIntro,   // párrafo específico: "¡Aprobaste tu cotización!" / "¡Firmaste tu contrato!"
  linkVerOnline,  // /propuesta/[token] o /contrato/[token], para "ver online" además del adjunto
  contacto,
  buffer,
  filename,
}: {
  to: string;
  subject: string;
  tituloEmail: string;
  preheader: string;
  mensajeIntro: string;
  linkVerOnline: string;
  contacto: ContactoEjecutivo;
  buffer: Buffer;
  filename: string;
}) {
  const { primaryColor, textColor } = await getEmailDesignTokens();

  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">${tituloEmail}</h1>
    <p style="margin: 0 0 16px;">${mensajeIntro}</p>
    <p style="margin: 0 0 24px;">Adjuntamos una copia en PDF para tus registros, con el respaldo de tu firma electrónica.</p>
    ${buildEmailButton("Ver online", linkVerOnline, primaryColor, textColor)}
    <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-top: 8px;">
      <p style="margin: 0 0 4px; font-weight: 600;">¿Tienes dudas o necesitas ayuda?</p>
      <p style="margin: 0;">Escríbele directamente a <strong>${contacto.nombre}</strong>${contacto.telefono ? ` (${contacto.telefono})` : ""} o responde este correo a <a href="mailto:${contacto.email}" style="color: ${primaryColor};">${contacto.email}</a>.</p>
    </div>
    <p style="margin: 24px 0 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  const html = await buildBaseEmail({ title: tituloEmail, preheader, contentHtml });

  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

  await resend.emails.send({
    from,
    to,
    subject,
    html,
    attachments: [{ filename, content: buffer }],
  });
}
```

Esto reutiliza exactamente `buildBaseEmail`/`buildEmailButton`/`getEmailDesignTokens` (mismo diseño de
marca que el resto de los correos, tal como pedía el encargo) y no introduce ningún componente visual
nuevo — solo una función de contenido.

### 1.3 Cambios en `POST /api/propuestas/[token]/decidir`

Después del `.update()` exitoso (línea 77) y **antes** del `return` final, si `decision === "aprobar"`:

```ts
if (parsed.data.decision === "aprobar") {
  // Se agenda con after() para no bloquear la respuesta al cliente con el
  // render del PDF + la llamada de red a Resend (ver §1.5 sobre por qué).
  after(async () => {
    try {
      const pdf = await renderPropuestaPdfBuffer(admin, token); // re-consulta:
      // en este punto el estado YA es "aprobada" (el .update() de arriba ya
      // se ejecutó y confirmó), así que el PDF re-renderizado acá SÍ trae el
      // sello de aceptación — es la misma garantía que resuelve 0.4.
      if (!pdf || !pdf.cotizacion.email) return;

      const contacto = await resolverContactoEjecutivo(admin, (pdf.propuesta as any).asignado_a);
      // Nota: `asignado_a` vive en `cotizaciones`, no en `propuestas` — el
      // helper debe leerlo de `pdf.cotizacion` si se decide incluirlo en el
      // select, o hacer una consulta liviana adicional a `cotizaciones` por
      // `propuesta.cotizacion_id` (ver nota de implementación abajo).

      await enviarCopiaDocumentoPDF({
        to: pdf.cotizacion.email,
        subject: `Tu cotización aprobada — Moiras Producciones`,
        tituloEmail: "¡Aprobaste tu cotización!",
        preheader: "Adjuntamos tu copia en PDF.",
        mensajeIntro: `Hola <strong>${pdf.cotizacion.nombre_cliente}</strong>, confirmamos que aprobaste tu cotización. Nuestro equipo comenzará a preparar los siguientes pasos para tu evento.`,
        linkVerOnline: `${SITE_URL}/propuesta/${token}`,
        contacto,
        buffer: pdf.buffer,
        filename: pdf.filename,
      });
    } catch (err) {
      console.error("Error enviando copia de cotización aprobada:", err);
    }
  });
}
```

**Nota de implementación real (no solo pseudocódigo):** `propuestas` no tiene `asignado_a` —
esa columna vive en `cotizaciones` (confirmado en `src/types/index.ts` línea 52). El `select` de
`renderPropuestaPdfBuffer` ya trae `cotizaciones(...)` pero hoy no pide `asignado_a` ni `id`. Hay que
agregar `asignado_a` a esa lista de columnas seleccionadas en `cotizaciones(...)` (no afecta el PDF,
ese campo simplemente no se usa ahí — el `PropuestaPDF.tsx` ya recibe `ejecutivo` por su propio join, y
ese es el mismo dato; de hecho, dado que `renderPropuestaPdfBuffer` **ya trae `ejecutivo` vía el join
`usuarios_crm`** para el PDF, lo más simple es **reusar ese mismo `ejecutivo`** en vez de duplicar la
resolución con `resolverContactoEjecutivo` — este último helper solo hace falta para el flujo de
Contrato, que no tiene un join equivalente hoy). Ver corrección en §1.4.

**Corrección de diseño:** para Propuesta, no hace falta `contacto-ejecutivo.ts` — el `ejecutivo` que ya
devuelve `renderPropuestaPdfBuffer()` (vía el join `usuarios_crm` que ya existe en el `select`) tiene
`nombre_completo`, `email`, `celular`, `telefono_whatsapp`, exactamente lo que necesita
`enviarCopiaDocumentoPDF`. Si `ejecutivo` es `undefined` (cotización sin `asignado_a`), se arma el
`ContactoEjecutivo` de fallback inline. `resolverContactoEjecutivo` solo se necesita para el flujo de
**Contrato** (§1.4), porque `renderContratoPdfBuffer` no trae hoy un join a `usuarios_crm` (el PDF de
Contrato no muestra "ejecutivo" en ningún lado) — ahí sí conviene el helper compartido para no agregar
un join nuevo solo para esto. Mantener `contacto-ejecutivo.ts` como el helper único para ambos casos
sigue siendo correcto y más simple de mantener a futuro (un solo lugar con la lógica de fallback), pero
la implementación real del caso Propuesta puede optar por el atajo de reusar `ejecutivo` si ya está en
mano — decisión de detalle, no de arquitectura.

`SITE_URL` y `after` deben importarse: `import { after } from "next/server";` (API estable desde
Next 15, disponible en Next 16.2.9) y la misma constante `SITE_URL` que ya usa
`src/app/api/admin/contratos/route.ts`.

### 1.4 Cambios en `POST /api/contrato/[token]/otp/verificar-y-firmar`

Mismo patrón, después de que `.update({ estado: "firmado", ... })` confirma (línea 133) — se recomienda
ubicarlo junto al bloque `try { await crearProyectoYOciDesdeContrato(...) }` (líneas 140-146), como un
segundo bloque independiente envuelto en su propio `try/catch` (un fallo en el envío del correo no debe
impedir ni la creación del proyecto/OCI ni la respuesta de éxito al cliente — mismo criterio que el
comentario ya existente en esa ruta: *"El contrato ya quedó firmado — este error no debe hacer creer al
cliente que la firma falló"*):

```ts
after(async () => {
  try {
    const pdf = await renderContratoPdfBuffer(admin, token); // re-consulta:
    // contrato.estado ya es "firmado" en este punto, así que el sello
    // "Firma verificada digitalmente" sí aparece en el PDF adjunto.
    if (!pdf || !pdf.cotizacion.email) return;

    const contacto = await resolverContactoEjecutivo(admin, (pdf.cotizacion as any).asignado_a);
    // cotizacion.asignado_a: agregar esa columna al `select` de
    // `renderContratoPdfBuffer` (hoy no la trae, no afecta el PDF).

    await enviarCopiaDocumentoPDF({
      to: pdf.cotizacion.email,
      subject: `Tu contrato firmado — Moiras Producciones`,
      tituloEmail: "¡Firmaste tu contrato!",
      preheader: "Adjuntamos tu copia en PDF con el respaldo de tu firma.",
      mensajeIntro: `Hola <strong>${pdf.cotizacion.nombre_cliente}</strong>, confirmamos la firma electrónica de tu contrato. Nuestro equipo se pondrá en contacto para coordinar los siguientes pasos de tu evento.`,
      linkVerOnline: `${SITE_URL}/contrato/${token}`,
      contacto,
      buffer: pdf.buffer,
      filename: pdf.filename,
    });
  } catch (err) {
    console.error("Error enviando copia de contrato firmado:", err);
  }
});
```

### 1.5 Por qué usar `after()` (Next 15+) en vez de `await` directo antes del `return`

Ambos endpoints son públicos, sin autenticación, e invocados por el clic del cliente en "Aprobar" /
"Firmar" — su latencia percibida importa para la UX. Renderizar un PDF con `@react-pdf/renderer`
(carga de fuentes desde `node_modules`, ver el comentario ya existente en `next.config.ts` sobre
`outputFileTracingIncludes`) y luego hacer una llamada de red a Resend agrega un tiempo no trivial
(típicamente cientos de ms a un par de segundos) que no tiene nada que ver con si la aprobación/firma
en sí fue exitosa. `vercel.json` no fija ningún `maxDuration` (usa el default del plan de Vercel), así
que sumar esto al camino síncrono también acerca la función al límite de timeout sin necesidad.
`after()` (API estable de Next.js, importada de `next/server`) permite devolver la respuesta al cliente
apenas el estado quedó guardado, y seguir ejecutando el render+envío del correo en segundo plano dentro
de la misma invocación de función serverless, sin que el cliente lo espere. Mismo criterio arquitectónico
que ya aplica el código existente al envolver el envío de Resend en `try/catch` sin bloquear la
respuesta en `src/app/api/admin/contratos/route.ts` — acá se lleva un paso más allá porque, a
diferencia de esa ruta (donde el usuario es un vendedor logueado que puede tolerar un pequeño delay
extra), estos 2 endpoints los golpea el cliente final desde su celular, típicamente con peor conexión.

**Alternativa descartada:** `await` directo bloqueante antes del `return`. Es más simple de leer y
depurar, pero agrega latencia real al clic del cliente y acerca el endpoint al límite de timeout de
Vercel sin necesidad. Se descarta porque el costo de `after()` (una línea de import, una función
envolvente) es bajo comparado con el beneficio.

### 1.6 Contenido de ambos correos — resumen de la decisión de diseño

- Mismo look & feel que el resto (header con logo, tarjeta blanca, footer) vía `buildBaseEmail` — cero
  HTML nuevo de layout, solo el `contentHtml` interno.
- Párrafo de "próximos pasos"/contacto: usa el ejecutivo asignado (`asignado_a` → `usuarios_crm`) si
  existe y está activo; si no, cae al contacto genérico del equipo (`EMAIL_EQUIPO`,
  `NEXT_PUBLIC_WHATSAPP_NUMBER`, ambas variables ya existentes — no hace falta ninguna variable de
  entorno nueva para esta parte).
- **No se envía nada al rechazar una Cotización** — el `after(...)` completo queda dentro del
  `if (parsed.data.decision === "aprobar")`, decisión #3 del encargo ya cerrada.
- El botón "Ver online" en el correo apunta al mismo link público que ya recibió el cliente
  originalmente (`/propuesta/[token]` o `/contrato/[token]`) — no es un link nuevo, es el mismo de
  siempre, ahora también reforzado con el fix de caché de §0.3 para que, si lo vuelve a abrir, muestre
  el estado correcto.

---

## 2. Fix de caché — resumen de archivos a tocar

| Archivo | Cambio |
|---|---|
| `src/app/propuesta/[token]/page.tsx` | Agregar `export const revalidate = 0;` (mismo patrón que los 15 `page.tsx` del panel admin) |
| `src/app/contrato/[token]/page.tsx` | Agregar `export const revalidate = 0;` |
| `src/app/api/pdf/propuesta/token/[token]/route.ts` | Agregar `export const dynamic = "force-dynamic";` + `"Cache-Control": "no-store"` en la respuesta (además del refactor de §1.1) |
| `src/app/api/pdf/contrato/token/[token]/route.ts` | Igual que arriba |

No se toca `src/app/api/pdf/[id]/route.ts` ni `src/app/api/pdf/contrato/[id]/route.ts` (las variantes
por `id` que usa el panel admin) — esas ya son dinámicas porque las Server Components que las enlazan
usan `createClient()` con `cookies()`, y no están involucradas en el bug reportado (el equipo siempre
ve datos frescos, tal como confirma el propio encargo).

---

## 3. Parte B.7 — Campo RUT: confirmado sin cambios

Revisado de nuevo `ContratoRutForm.tsx` (líneas 36-48) y `src/app/api/contrato/[token]/rut/route.ts`
(línea 34): el RUT se autoformatea en el `onChange` (puntos + guión), se valida en vivo con
`isValidRutCL()` de `src/lib/utils.ts` mostrando error inline, el botón "Generar Contrato" queda
deshabilitado hasta que `rutValido` sea verdadero, y el servidor vuelve a validar con
`isValidRutCL(parsed.data.rut)` antes de aceptar el body — no hay ninguna ruta donde un RUT inválido
pueda colarse. **No se encontró ningún bug real al revisarlo.** No se toca este campo.

---

## 4. Parte B.8 — Autocompletado de Nombre por RUT (rutificador de terceros)

### 4.1 Proveedores investigados (Apify Store)

Se evaluaron 2 actors concretos de Apify que scrapean registros públicos chilenos (padrón
electoral/registro civil) y devuelven nombre a partir de un RUT:

| | `conceai/rutificador-2026` | `scraperschile/rutificador` |
|---|---|---|
| Precio | desde US$2.00 / 1.000 resultados (pay-per-event, sin cargo de plataforma aparte) | desde US$3.00 / 1.000 resultados |
| Output | `rut`, `name`, `firstName`, `lastName`, `gender`, `nationality`, `primaryAddressLine`, `primaryCommune`, `primaryRegion`, `birthDate` | `name`, `rut`, `sex`, `address`, `city`, `status` (success/no_results/failed) |
| Input | `ruts: string[]` (o `queries` por nombre) | `searchType: "rut"\|"nombre"`, `term` |
| Endpoint síncrono | `POST /v2/acts/conceai~rutificador-2026/run-sync-get-dataset-items?token=...` | `POST /v2/acts/scraperschile~rutificador/run-sync-get-dataset-items?token=...` |
| Auth | Token de Apify como query param o Bearer header | Igual |

**Recomendación: `conceai/rutificador-2026`** como proveedor primario — es más barato, devuelve
`firstName`/`lastName` por separado (útil si en algún momento se quiere prellenar Nombre y Apellido por
separado en vez de un solo campo), y el endpoint síncrono (`run-sync-get-dataset-items`) devuelve el
resultado directo en la respuesta HTTP sin necesidad de hacer polling — ideal para una llamada dentro de
una API route de Next.js que necesita responder rápido. `scraperschile/rutificador` queda documentado
como alternativa si `conceai/rutificador-2026` cambia de precio/calidad o deja de mantenerse (ambos
scrapean fuentes similares, así que son intercambiables sin cambiar el resto del diseño — solo el
nombre del actor y el mapeo de campos de salida).

**Nota de precio a validar antes de contratar:** los precios de actors de Apify pueden cambiar y a
veces incluyen un mínimo mensual de plan de Apify (aparte del costo por resultado) — confirmar el costo
real en la consola de Apify antes de comprometerse, este plan documenta el precio encontrado al momento
de la investigación (julio 2026), no una cotización vigente garantizada.

### 4.2 Diseño de la integración — server-side, nunca la key en el cliente

**Variables de entorno nuevas:**

| Variable | Descripción |
|---|---|
| `APIFY_API_TOKEN` | Token de la cuenta de Apify (server-only, nunca `NEXT_PUBLIC_`) |
| `APIFY_ACTOR_RUTIFICADOR` | Slug del actor, ej. `conceai~rutificador-2026` — como variable (no hardcodeado) para poder cambiar de proveedor sin tocar código si hace falta |

**Archivo nuevo: `src/app/api/contrato/[token]/nombre-sugerido/route.ts`** (ruta pública, pero **scoped
al token del contrato** — igual que `rut/route.ts` — para reusar la infraestructura de
rate-limit/idempotencia ya existente y evitar que cualquiera pueda usarla como un rutificador gratuito
de terceros contra la cuenta de Apify de la empresa):

```ts
const schema = z.object({ rut: z.string().trim().min(1) });

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success || !isValidRutCL(parsed.data.rut)) {
    return NextResponse.json({ nombre: null }, { status: 200 }); // degrada, no 400
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  // Reusa el mismo limitador que ya protege rut/route.ts, con su propio tipo
  // de evento para no compartir cupo con el flujo de RUT/OTP.
  if (await excedeLimiteEnvios(admin, ip, ["contrato_nombre_sugerido_intento"])) {
    return NextResponse.json({ nombre: null }, { status: 200 });
  }

  // Confirma que el token corresponde a un contrato real y no firmado, para
  // no gastar cuota de Apify en tokens inválidos o ya cerrados.
  const { data: contrato } = await admin
    .from("contratos")
    .select("id, estado")
    .eq("token", token)
    .maybeSingle();
  if (!contrato || contrato.estado === "firmado") {
    return NextResponse.json({ nombre: null }, { status: 200 });
  }

  if (!process.env.APIFY_API_TOKEN) {
    return NextResponse.json({ nombre: null }, { status: 200 }); // no configurado aún — degrada
  }

  try {
    const actor = process.env.APIFY_ACTOR_RUTIFICADOR ?? "conceai~rutificador-2026";
    const res = await fetch(
      `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${process.env.APIFY_API_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruts: [formatRutCL(parsed.data.rut)] }),
        signal: AbortSignal.timeout(6000), // nunca hacer esperar al formulario más de ~6s
      }
    );
    if (!res.ok) return NextResponse.json({ nombre: null }, { status: 200 });

    const items = await res.json();
    const nombre = items?.[0]?.name ?? null;
    return NextResponse.json({ nombre }, { status: 200 });
  } catch (err) {
    console.error("Error consultando rutificador (Apify):", err);
    return NextResponse.json({ nombre: null }, { status: 200 }); // nunca bloquear el formulario
  }
}
```

**Regla de diseño no negociable (ya definida por el cliente):** esta ruta **siempre** responde `200`
con `{ nombre: string | null }` — nunca un error que el formulario tenga que manejar como caso especial.
Si Apify está caído, sin token configurado, sin resultados, con timeout, o el RUT aún no es válido, el
resultado es el mismo desde el punto de vista del formulario: no hay sugerencia, y el cliente escribe su
nombre a mano como hoy.

### 4.3 Cambios en `ContratoRutForm.tsx`

- Al perder foco el campo RUT (`onBlur`) con un RUT válido (no en cada tecla — evita gastar cuota de
  Apify por cada dígito escrito), llamar `POST /api/contrato/[token]/nombre-sugerido`.
- Si vuelve `{ nombre: "JUAN PÉREZ SOTO" }` y el campo Nombre **todavía está vacío** (no pisar algo que
  el cliente ya escribió), prellenarlo y mostrar una etiqueta pequeña debajo del campo:
  *"Sugerido automáticamente — puedes corregirlo si no es exacto"* (texto exacto a definir con
  diseño/copy, pero el criterio "sugerencia editable, nunca dato de fuente oficial" es no negociable
  por el propio encargo). El campo **sigue siendo un `<Input>` normal, editable en todo momento** — no
  se agrega ningún estado de "solo lectura" ni bloqueo.
- La etiqueta desaparece apenas el cliente edita el campo manualmente (`onChange` limpia el estado de
  "fue autocompletado").
- Si la llamada falla o no encuentra nombre, no pasa nada visible — el campo queda como está hoy (el
  cliente escribe a mano).

### 4.4 Riesgo legal — ya conocido y aceptado por el cliente, solo se documenta el diseño defensivo

El cliente ya fue advertido del riesgo de usar datos de un scraper de terceros sobre el padrón
electoral en un documento vinculante (Ley 21.719) y decidió seguir adelante. El diseño de este plan
minimiza (no elimina) ese riesgo: el dato nunca se guarda como "verificado", nunca se usa para
autocompletar el RUT en sí (que ya se valida por dígito verificador, sin depender de terceros), y el
propio cliente debe confirmar/corregir el nombre antes de poder firmar — el nombre final que queda en
el contrato es siempre el que el cliente efectivamente envía en el formulario, sea el sugerido sin
tocar o uno corregido a mano. No se persiste en ningún lado el hecho de que un nombre vino "sugerido
por Apify" vs "escrito a mano" — no hace falta para el objetivo (solo UX de autocompletado), y guardarlo
agregaría superficie de datos de terceros sin necesidad.

---

## 5. Parte B.9 — Google Places Autocomplete (New) para Dirección — BLOQUEADO hasta que el cliente entregue la API key

### 5.1 Estado: bloqueado, mismo patrón que `WHATSAPP_ACCESS_TOKEN`

Igual que documenta `CRM-PROGRESO.md` para la integración de WhatsApp ("Conseguir un número de
teléfono nuevo... Agregar en Vercel las variables nuevas..."), esta parte **no se puede desplegar a
producción hasta que el cliente**:
1. Cree (o designe) una cuenta de Google Cloud con facturación habilitada (la API key no funciona sin
   una cuenta de facturación asociada, aunque el uso quede dentro del tramo gratuito).
2. Habilite la **Places API (New)** en esa cuenta.
3. Genere una API key y la restrinja (ver 5.4).
4. Entregue la key para cargarla en Vercel como variable de entorno.

El código de esta sección **sí se puede construir ahora** con un fallback funcional (campo de texto
libre, igual que hoy) mientras no exista la key — no bloquea el resto del trabajo de este documento.

### 5.2 Cómo funciona el cobro por sesión (investigado — Google, vigente desde marzo de 2025)

Desde el 1 de marzo de 2025, Google reemplazó el crédito mensual de US$200 por **cupos gratuitos por
SKU**: 10.000 llamadas gratis al mes para SKUs "Essentials", 5.000 para "Pro", 1.000 para "Enterprise"
— sin pool compartido entre SKUs.

Para Autocomplete (New), el mecanismo relevante es el **cobro por sesión**, no por letra tecleada:
- Una sesión empieza con el primer request de Autocomplete que incluye un **session token**, y termina
  cuando se hace el request de Place Details (o Address Validation) reusando ese mismo token.
- Si el Place Details que cierra la sesión pide **solo campos del nivel Essentials** (dirección
  formateada, componentes de dirección, coordenadas, viewport, Plus Code, tipos), las primeras 12
  llamadas de Autocomplete dentro de esa sesión se cobran individualmente y el resto son gratis; el
  Place Details final se cobra aparte, a la tarifa Essentials.
- Si el Place Details que cierra la sesión pide campos de nivel Pro/Enterprise, **todas** las llamadas
  de Autocomplete de esa sesión son gratis (solo se cobra el Place Details, a tarifa más alta).
- Si la sesión se abandona sin llegar a un Place Details (el cliente nunca selecciona una sugerencia),
  el Autocomplete revierte a cobro por-request individual — no hay descuento de sesión.

**Diseño para este proyecto: pedir solo campos Essentials en el Place Details final** —
`formattedAddress`, `addressComponents`, `location` — que es exactamente lo que necesita el campo
Dirección del formulario (no se necesita horario de atención, fotos, ni ningún dato de nivel Pro de un
negocio; es la dirección de un evento/domicilio, no un lugar comercial). Esto mantiene el costo lo más
bajo posible dentro del comportamiento esperado (bajo volumen: un formulario de firma de contrato, no
un buscador de alto tráfico), y siempre dentro o cerca del tramo gratuito de 10.000/mes.

### 5.3 Diseño de sesión — dos rutas de implementación

**Opción A (recomendada): Web Component de Google, cliente, key restringida por dominio.**
Google distribuye el widget nuevo de Autocomplete como un *custom element* (`gmp-place-autocomplete` /
`PlaceAutocompleteElement`) que se carga con el bootstrap loader de Maps JavaScript API
(`<script>` dinámico con `libraries=places`). Es la única forma de obtener la caja de sugerencias
desplegable "oficial" de Google sin reconstruirla a mano. La API key para este loader **se expone en el
navegador por diseño de Google** (no es un secreto tipo `SUPABASE_SERVICE_ROLE_KEY`) — se protege
restringiéndola en la consola de Google Cloud por **HTTP referrer** (solo funciona si el request viene
del dominio de Moiras Producciones), no manteniéndola oculta. Esto es el patrón estándar de la propia
documentación de Google y el que usa la inmensa mayoría de integraciones de Places Autocomplete en
producción.

- Variable de entorno: `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (con el prefijo `NEXT_PUBLIC_` a propósito,
  porque **debe** llegar al navegador — no es un error de seguridad, es cómo Google diseñó este
  producto; la protección real es la restricción por dominio en la consola de Google Cloud, que debe
  configurarse junto con la key).
- El componente nuevo `src/components/GoogleAddressAutocomplete.tsx` (`"use client"`) carga el script
  solo si `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` existe; si no existe, renderiza el `<Input>` de texto libre
  actual sin ningún cambio visible — esto es lo que corre en producción **hasta que el cliente entregue
  la key**, sin bloquear el resto del deploy.
- Maneja el `AutocompleteSessionToken` en el propio componente: se crea uno nuevo al montar/cuando el
  campo se vacía, se reusa en cada tecleo mientras el usuario escribe, y se descarta (se genera uno
  nuevo) apenas se resuelve un Place Details — sea porque el cliente seleccionó una sugerencia o porque
  pasaron ~3 minutos sin actividad (recomendación de Google para evitar sesiones "colgadas").
- Al seleccionar una sugerencia, se pide Place Details con el *field mask* Essentials (§5.2) y se
  vuelca `formattedAddress` al mismo `<Input>` de dirección que existe hoy — **el campo sigue siendo
  editable a mano después**, tal como pide el encargo (direcciones rurales sin cobertura de Google
  deben poder escribirse igual).

**Opción B (alternativa, más trabajo, key nunca en el cliente):** proxear cada tecleo a través de una
API route propia (`POST /api/contrato/[token]/lugares-sugeridos`) que llama el REST endpoint
`places:autocomplete` de Google con una key 100% server-side (`GOOGLE_MAPS_API_KEY`, sin
`NEXT_PUBLIC_`), y construir la lista desplegable de sugerencias a mano en React (sin el widget oficial
de Google). Se descarta como opción principal porque: (a) reconstruir la UX de la caja de sugerencias
(teclado, resaltado, accesibilidad) es trabajo no trivial que Google ya resuelve gratis en la Opción A;
(b) el session token igual tendría que viajar del cliente al proxy en cada tecleo, así que no gana
nada en términos de "ocultar" el flujo, solo oculta la key — y ocultarla no es necesario porque el
propio mecanismo de restricción por dominio de Google ya cubre el riesgo real (uso no autorizado desde
otro sitio). Queda documentada como alternativa si en el futuro se quisiera evitar cualquier llamada de
red directa del navegador a Google (ej. por una política de CSP más estricta que la actual).

**Este plan recomienda la Opción A.**

### 5.4 Cambio necesario en `next.config.ts` (CSP) — bloqueante técnico a no olvidar

La CSP actual (`next.config.ts`, líneas 3-14) **no permite** cargar el script de Google Maps ni
conectar a sus dominios:
```
script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com
connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com
img-src 'self' data: https://lh3.googleusercontent.com https://*.supabase.co
```
Sin ampliarla, el navegador bloquearía el script del widget aunque el código y la key estén
perfectamente configurados — esto **no es opcional**, es un prerequisito técnico del propio CSP ya
existente en el proyecto. Cambios necesarios cuando se implemente esta parte:
- `script-src`: agregar `https://maps.googleapis.com`
- `connect-src`: agregar `https://maps.googleapis.com` y `https://places.googleapis.com`
- `img-src`: agregar `https://maps.gstatic.com` y `https://maps.googleapis.com` (el widget carga
  íconos/sprites propios)

### 5.5 Documentación a agregar (mismo formato que `WHATSAPP_ACCESS_TOKEN` en `CRM-PROGRESO.md`)

Agregar una entrada en `CRM-PROGRESO.md`, sección de bloqueos pendientes, con el mismo formato ya usado
para WhatsApp:

> **Google Places Autocomplete (Dirección del Contrato) — bloqueado hasta que entregues la API key.**
> Pasos: 1) crear/designar cuenta de Google Cloud con facturación; 2) habilitar "Places API (New)";
> 3) crear una API key y restringirla por HTTP referrer a los dominios de producción (y
> `localhost:3000` para desarrollo, si se prueba localmente); 4) agregar `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
> en Vercel. Mientras tanto, el campo Dirección sigue funcionando como texto libre, igual que hoy — no
> bloquea nada más de este sistema.

Y en `CLAUDE.md`, tabla de Variables de Entorno, agregar la fila `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`.

---

## 6. Modelo de datos — resumen

**No se necesita ninguna migración SQL para este trabajo completo (Parte A y Parte B).** Confirmado:
- Idempotencia de envío de correo: cubierta por los `409` ya existentes (§0.5), no hace falta columna
  `copia_enviada`.
- `asignado_a` ya existe en `cotizaciones` (§1.3/1.4) — solo hay que agregarlo a 2 `select` que hoy no
  lo piden.
- El rutificador (Parte B.8) no persiste nada — es una sugerencia efímera, solo en memoria del
  formulario del cliente hasta que envía el contrato.
- Google Places (Parte B.9) tampoco persiste nada nuevo — el resultado final sigue guardándose en la
  misma columna `direccion` de `clientes` que ya existe, vía la misma ruta `rut/route.ts` que ya la
  actualiza hoy (línea 76).

---

## 7. Lista exacta de archivos a crear/modificar

### Crear

| Archivo | Propósito |
|---|---|
| `src/lib/pdf/render-propuesta.ts` | Extrae el render a Buffer de la Propuesta (§1.1) |
| `src/lib/pdf/render-contrato.ts` | Extrae el render a Buffer del Contrato (§1.1) |
| `src/lib/crm/contacto-ejecutivo.ts` | Resuelve contacto (ejecutivo asignado o fallback equipo) (§1.2) |
| `src/lib/email/enviar-copia-documento.ts` | Helper genérico de envío con adjunto vía Resend (§1.2) |
| `src/app/api/contrato/[token]/nombre-sugerido/route.ts` | Proxy server-side al rutificador de Apify (§4.2) |
| `src/components/GoogleAddressAutocomplete.tsx` | Widget de dirección con fallback a texto libre (§5.3) |

### Modificar

| Archivo | Cambio |
|---|---|
| `src/app/api/pdf/propuesta/token/[token]/route.ts` | Usar `renderPropuestaPdfBuffer`; agregar `force-dynamic` + `Cache-Control: no-store` (§1.1, §2) |
| `src/app/api/pdf/contrato/token/[token]/route.ts` | Igual, con `renderContratoPdfBuffer` (§1.1, §2) |
| `src/app/propuesta/[token]/page.tsx` | Agregar `export const revalidate = 0;` (§2) |
| `src/app/contrato/[token]/page.tsx` | Agregar `export const revalidate = 0;` (§2) |
| `src/app/api/propuestas/[token]/decidir/route.ts` | Enviar copia por correo al aprobar, vía `after()` (§1.3) |
| `src/app/api/contrato/[token]/otp/verificar-y-firmar/route.ts` | Enviar copia por correo al firmar, vía `after()` (§1.4) |
| `src/components/ContratoRutForm.tsx` | Autocompletar Nombre por RUT (§4.3); integrar `GoogleAddressAutocomplete` en el campo Dirección (§5.3) |
| `next.config.ts` | Ampliar CSP para dominios de Google Maps (§5.4) — **solo cuando se construya la Parte B.9** |
| `CRM-PROGRESO.md` | Documentar bloqueo de Google Places (§5.5) |
| `CLAUDE.md` | Agregar `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` a la tabla de variables de entorno (§5.5); opcionalmente `APIFY_API_TOKEN`/`APIFY_ACTOR_RUTIFICADOR` si se documentan ahí también |

---

## 8. Fases de construcción recomendadas y su orden

### Fase 1 — Parte A: bug ya en producción, máxima prioridad

1. Refactor de extracción de renders (§1.1) — `render-propuesta.ts` / `render-contrato.ts`, ajustando
   los 2 Route Handlers existentes para usarlos. Verificar que el PDF descargado desde el panel admin y
   desde el link público siguen siendo pixel-idénticos a hoy (no debería cambiar nada visible, es un
   refactor puro).
2. Fix de caché (§0.3, §2): `revalidate = 0` en las 2 páginas, `force-dynamic` + `Cache-Control` en las
   2 rutas de PDF. Probar de punta a punta: aprobar una cotización de prueba, recargar
   `/propuesta/[token]` y confirmar que el sello aparece sin necesidad de deploy nuevo ni purga manual
   de caché.
3. Helpers de correo (§1.2): `contacto-ejecutivo.ts`, `enviar-copia-documento.ts`.
4. Integrar el envío en `decidir/route.ts` (§1.3) y `verificar-y-firmar/route.ts` (§1.4), con `after()`.
5. Pruebas de punta a punta: aprobar una cotización de prueba con un correo real → confirmar que llega
   el correo con el PDF adjunto y el sello de aceptación visible en el adjunto → repetir para firma de
   contrato → confirmar que rechazar una cotización **no** manda correo.

### Fase 2 — Parte B.8: autocompletado de Nombre (no depende de terceros que el cliente deba configurar)

6. Crear cuenta/token en Apify, confirmar precio real vigente y elegir entre `conceai/rutificador-2026`
   y `scraperschile/rutificador` (§4.1).
7. Ruta `nombre-sugerido/route.ts` (§4.2) + cambios en `ContratoRutForm.tsx` (§4.3).
8. Probar con RUTs reales (con consentimiento) y con RUTs inexistentes/Apify caído simulando el token
   vacío, para confirmar que el formulario nunca se bloquea.

### Fase 3 — Parte B.9: Google Places — bloqueada hasta que el cliente entregue la API key

9. **Bloqueante externo, no técnico:** esperar a que el cliente complete los 4 pasos de §5.1.
10. Mientras tanto, se puede construir `GoogleAddressAutocomplete.tsx` completo y probarlo con una key
    de desarrollo propia (temporal, restringida a `localhost`) para no dejar todo el trabajo de código
    pendiente del bloqueo — solo el despliegue a producción con la key real del cliente queda
    bloqueado.
11. Al recibir la key: ampliar CSP (§5.4), cargar `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` en Vercel, probar
    en producción con direcciones reales y una dirección rural (para confirmar el fallback manual).
12. Actualizar `CRM-PROGRESO.md` marcando esta fase completa.

---

## 9. Riesgos y trade-offs a decidir con el cliente

Nada de lo listado abajo contradice el alcance ya cerrado — son detalles que el grill no cubrió
explícitamente y que conviene que el cliente confirme antes de programar, sin bloquear el resto.

### 9.1 — ¿El correo de copia debe ir también al ejecutivo asignado (copia interna), o solo al cliente?

El encargo especifica el correo al **cliente**. No queda claro si el equipo también quiere una copia
(CC) del PDF final por correo, o si le basta con verlo en el panel admin (que ya funciona
correctamente). Este plan asume, por defecto, que **no** se envía copia interna por correo (el panel
admin ya es la fuente de verdad para el equipo) — confirmar si se prefiere agregar un `bcc` al
ejecutivo asignado, que sería un cambio de una línea sobre el diseño de §1.2.

### 9.2 — ¿Qué pasa si `cotizacion.email` está vacío o mal formado?

Es un campo obligatorio en el cotizador público (`Step3`), así que en la práctica no debería pasar para
cotizaciones que llegaron por la web — pero las cotizaciones creadas manualmente por el panel (ver
`PLAN-d8b-cotizaciones.md`, capacidad aún no construida) podrían, en teoría, tener datos incompletos si
un vendedor las deja a medias. El diseño de §1.3/§1.4 ya contempla esto (`if (!pdf.cotizacion.email)
return;` dentro del `after()`, sin lanzar error) — se documenta acá solo para que quede explícito que es
un guardado silencioso, no un error visible para nadie; si se prefiere que quede una alerta interna
(ej. una fila en `actividades` con `tipo: "copia_email_omitida_sin_correo"`), es un agregado menor.

### 9.3 — Auditoría: ¿vale la pena registrar en `actividades` que se envió la copia?

No es estrictamente necesario (el propio log de Resend ya deja rastro de los envíos), pero sería
consistente con el patrón ya usado en el resto del CRM (`propuesta_decision_intento`,
`contrato_firmado`, etc.) agregar `tipo: "propuesta_copia_enviada"` / `tipo: "contrato_copia_enviada"`
en `actividades` dentro del mismo bloque `after()`, para que aparezca en la pestaña "Actividad" del
detalle de la cotización sin tener que salir a revisar el dashboard de Resend. Se recomienda agregarlo
por ser de costo casi nulo, pero no es indispensable para resolver el bug reportado.

### 9.4 — Condición de carrera de idempotencia (preexistente, no introducida por este trabajo)

Mencionado en §0.5: si dos requests llegan casi simultáneamente al mismo endpoint público antes de que
el primer `.update()` confirme, en teoría ambos podrían pasar el chequeo de estado y ambos disparar el
envío de correo (dos copias del mismo PDF al cliente — molesto, pero no un error de datos ni de
seguridad). Es un riesgo que ya existía antes de este trabajo (aplicaría igual de existir hoy sin
correo, solo que sería invisible). Si se quiere cerrar del todo, la solución es hacer el `.update()`
condicional y atómico (`.update(...).eq("estado", "enviada")` en vez de leer-luego-actualizar) y tratar
un `0 rows affected` como "alguien más ya lo procesó". Se documenta como mejora futura, no bloqueante
para este plan — el escenario requiere que el cliente haga doble clic muy rápido o abra el link en dos
pestañas a la vez, de probabilidad baja para un flujo de un solo uso.

### 9.5 — `after()` en el entorno de Vercel: confirmar comportamiento en el plan contratado

`after()` está soportado en Vercel, pero el tiempo de ejecución que corre "después" de la respuesta
igual cuenta contra el límite de duración de la función serverless (no es un cron ni una cola separada
— sigue siendo la misma invocación, solo que el cliente ya recibió su respuesta). Con un PDF de pocas
páginas y un solo llamado a Resend, el tiempo total debería quedar cómodo incluso en el plan más básico
de Vercel, pero conviene confirmarlo con una prueba real de punta a punta (Fase 1, paso 5) antes de dar
por cerrada la Parte A, en vez de asumirlo solo por el análisis en este documento.

---

## 10. Resumen de lo que NO hace falta construir

- Ninguna migración SQL (§6).
- Ninguna columna nueva de "copia enviada" — la idempotencia ya existente en `decidir` y
  `verificar-y-firmar` alcanza (§0.5).
- Ningún cambio al campo RUT del formulario de firma — ya está bien (§3).
- Ningún componente de dropdown de sugerencias construido a mano para Google Places — se usa el widget
  oficial de Google (Opción A, §5.3), no se reconstruye esa UX desde cero.
- Ninguna persistencia de "el nombre fue sugerido por Apify" — es una sugerencia efímera de UX, no un
  dato del sistema (§4.4).
- Ningún cambio a los PDF descargados desde el panel admin (`/api/pdf/[id]` y
  `/api/pdf/contrato/[id]`) — el bug reportado y el fix son específicos de las rutas públicas por token.
