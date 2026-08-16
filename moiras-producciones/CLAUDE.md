# Moiras Producciones

Sitio web de producción de eventos chilena: vitrina pública con cotizador multi-paso (8 pasos) + panel CRM admin con pipeline de leads y generador de PDFs de presupuesto.

## Idioma

Responder siempre en español latino neutro (sin "vosotros", sin modismos marcados de un
país específico). El código, identificadores y nombres técnicos se mantienen en inglés
según convención del stack.

## Comandos

- `pnpm dev` — Servidor de desarrollo (http://localhost:3000)
- `pnpm build` — Build de producción (verificar TypeScript sin errores)
- `pnpm lint` — ESLint

## Stack

Next.js 16 App Router + TypeScript + Tailwind CSS v4 + shadcn/ui + Supabase (DB/Auth/Storage) + Resend (emails) + @react-pdf/renderer + Vercel

## Arquitectura

### Estructura de rutas
- `src/app/(public)/` — Rutas públicas con Header + Footer (Inicio, Nosotros, Servicios, Portafolio, Contacto, Cotizar)
- `src/app/admin/` — Panel admin protegido por middleware (Dashboard, Cotizaciones, Portafolio)
- `src/app/api/` — Route handlers: cotizaciones (POST/PATCH), portafolio (POST), pdf (GET)

### Flujo de datos
- **Rutas públicas**: Server Components por defecto → query directa a Supabase desde servidor
- **Cotizador**: Client Component (`CotizadorWizard`) → estado local + localStorage → POST a /api/cotizaciones
- **Admin**: Server Components leen datos → Client Components mutan via fetch a API routes → router.refresh()
- **Auth**: middleware.ts protege /admin/* → Supabase Auth cookie → createServerClient en RSC

### Clientes Supabase
- `src/lib/supabase/client.ts` — `createBrowserClient()` — usar en 'use client' components
- `src/lib/supabase/server.ts` — `createServerClient()` con cookies — usar en RSC, Route Handlers, middleware

### Datos de servicios
- `src/config/servicios.ts` — Array estático de 5 servicios con slug, título, descripción, features; NO CMS
- Las páginas `/servicios/[slug]` usan `generateStaticParams()` leyendo este archivo

## Design System

**Fuente de verdad: `src/app/globals.css`** (tokens CSS, modo claro/oscuro) — no esta sección.

### Colores (tokens CSS en globals.css, ambos modos)
- Primary: `#FF6A00` (naranja fuego) — CTAs, links, ring de foco
- Secondary: `#FFB000` (amarillo dorado)
- Accent: `#00A8BF` claro / `#00E5FF` oscuro (cian eléctrico)
- Background: `#F8F9FA` claro / `#0B0B0D` oscuro; Card: `#FFFFFF` / `#1F1F23`
- Destructive: `#DC2626`, Success: `#16A34A`
- **Paleta configurable**: los 3 acentos de marca se pueden cambiar desde el panel
  (Ajustes → Empresa y sitio) — presets en `src/config/paletas.ts`, aplicados como
  overrides de variables CSS en `src/app/layout.tsx` vía `configuracion_sitio` (DB).
  Los fondos/textos neutros nunca cambian por configuración.

### Tipografía
- Headings (H1-H3): Urbanist — variable `--font-urbanist` (`font-heading`)
- Body y UI: Plus Jakarta Sans — variable `--font-jakarta`
- Script decorativa: Caveat — variable `--font-script` (una línea por sección máx.)

### Layout
- Max width: `.container-site` (`max-w-7xl px-6 md:px-12`)
- Radios: botones = pill (`rounded-full`); cards/inputs = `rounded-lg`/`rounded-xl`
- Logo: componente `src/components/layout/Logo.tsx` — apunta a `/api/logo/[variante]`,
  que sirve el logo configurado desde el panel (2 variantes claro/oscuro) o el original

### Configuración del sitio (tabla `configuracion_sitio`, fila única)
Editable en Ajustes → Empresa y sitio (solo admin): logo (2 variantes), paleta,
datos de empresa (razón social, RUT — usados por contratos y PDFs vía
`getDatosEmpresa()` en `src/lib/config-sitio.ts`, con fallback a env), redes
sociales (Footer), horarios de atención, tope de eventos por día.
Cacheada con tag `config-sitio` — mutar SIEMPRE vía las rutas
`/api/admin/configuracion*` que llaman `revalidateTag`.

## Respaldo cifrado para traspaso a otro equipo

`.env.local` y `.env.production.check` tienen secretos reales (Supabase service role, tokens
de WhatsApp Business, Resend, Groq/OpenRouter/NVIDIA, Apify). NUNCA se suben en texto plano
— están excluidos en `.gitignore`. En su lugar, el repo trae `.env.local.gpg` y
`.env.production.check.gpg`: los mismos archivos cifrados con GPG simétrico (AES256).

**Para descifrarlos en un equipo nuevo:**
1. Pide al usuario la passphrase (gestor de contraseñas, entrada "Moira Producciones — .env.gpg").
2. Desde esta carpeta:
   ```bash
   gpg --batch --yes --decrypt --passphrase "LA_PASSPHRASE" .env.local.gpg > .env.local
   gpg --batch --yes --decrypt --passphrase "LA_PASSPHRASE" .env.production.check.gpg > .env.production.check
   ```
3. No hay base de datos local que restaurar — Supabase es un servicio en la nube, los datos
   ya están ahí; solo se necesitan las credenciales de arriba para conectarse.

**Si `.env.local` cambia**, re-generar el `.gpg` correspondiente con la misma passphrase y
volver a comitear — nunca dejar el `.env` en texto plano en el repo.

## Variables de Entorno

| Variable | Descripción |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anon pública Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave server (solo en server-side) |
| `RESEND_API_KEY` | API key Resend |
| `RESEND_FROM_EMAIL` | Email remitente (dominio verificado) |
| `EMAIL_EQUIPO` | Email del equipo que recibe leads |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Número WhatsApp con código país (ej: 56912345678) |
| `NEXT_PUBLIC_SITE_URL` | URL base producción |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Autocompletado de dirección (Places) en el formulario de firma del Contrato — se expone al navegador a propósito, protegida por restricción de dominio en Google Cloud, no por ocultamiento. Opcional: sin ella, el campo cae a texto libre normal. |
| `APIFY_API_TOKEN` | Token de Apify para el rutificador (sugerencia de Nombre por RUT en el formulario de firma). Opcional: sin él, la sugerencia simplemente no aparece. |
| `APIFY_ACTOR_RUTIFICADOR` | Slug del actor de Apify a usar (default: `conceai~rutificador-2026`) |
| `OPENROUTER_API_KEY` | API key de OpenRouter para el agente de IA de WhatsApp: texto + tool calling y descripción de imagen/video (modelo `openai/gpt-4o-mini`), Fase 5b |
| `GROQ_API_KEY` | API key de Groq (capa gratuita) solo para transcripción de audio del agente de IA de WhatsApp, Fase 5b |

## Reglas No Negociables

1. **Server Components por defecto.** Solo agregar `"use client"` cuando el componente necesita: useState, useEffect, event listeners, o acceso al DOM.
2. **Siempre `next/image`** para imágenes. Nunca `<img>`. Siempre definir `width`, `height` o `fill` + `sizes`.
3. **El cotizador persiste en localStorage.** Al montar `CotizadorWizard`, leer `localStorage.getItem('cotizador_draft')`; al cambiar de paso, guardar el estado parcial. Limpiar en submit exitoso.
4. **Validación con Zod en todas las API routes.** Nunca confiar en datos del cliente sin validar. Si falla Zod → retornar 400 con detalles.
5. **No commitear `.env.local`** — está en `.gitignore`. Usar `.env.example` como plantilla.
6. **Mobile-first siempre.** Estilos base para móvil, breakpoints `md:` y `lg:` para desktop.
7. **El PDF se genera en servidor.** La API route `/api/pdf/[id]` usa `renderToStream()` de @react-pdf/renderer.
8. **RLS activado en Supabase.** No desactivar Row Level Security.
