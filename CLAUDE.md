# Moiras Producciones

Sitio web de producción de eventos chilena: vitrina pública con cotizador multi-paso (8 pasos) + panel CRM admin con pipeline de leads y generador de PDFs de presupuesto.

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

### Colores (tokens CSS en globals.css)
- Primary: `#DB2777` — CTAs, links, acentos
- Accent: `#A16207` — detalles dorados
- Background: `#FDF2F8` — fondo general
- Foreground: `#831843` — texto principal
- Muted: `#F0EDF4` — fondos alternativos
- Border: `#FBCFE8`
- Destructive: `#DC2626`

### Tipografía
- Headings (H1-H3): Playfair Display 700 — variable `--font-playfair`
- Body y UI: Plus Jakarta Sans 400/600 — variable `--font-jakarta`
- Decorativa: Great Vibes 400 — solo tagline logo — variable `--font-great-vibes`

### Layout
- Max width: `max-w-7xl` (1280px) con `mx-auto px-6`
- Border radius: `rounded-lg` (8px) default, `rounded-xl` (12px) para cards
- Sombras: `shadow-sm` default, `shadow-md` en hover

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

## Reglas No Negociables

1. **Server Components por defecto.** Solo agregar `"use client"` cuando el componente necesita: useState, useEffect, event listeners, o acceso al DOM.
2. **Siempre `next/image`** para imágenes. Nunca `<img>`. Siempre definir `width`, `height` o `fill` + `sizes`.
3. **El cotizador persiste en localStorage.** Al montar `CotizadorWizard`, leer `localStorage.getItem('cotizador_draft')`; al cambiar de paso, guardar el estado parcial. Limpiar en submit exitoso.
4. **Validación con Zod en todas las API routes.** Nunca confiar en datos del cliente sin validar. Si falla Zod → retornar 400 con detalles.
5. **No commitear `.env.local`** — está en `.gitignore`. Usar `.env.example` como plantilla.
6. **Mobile-first siempre.** Estilos base para móvil, breakpoints `md:` y `lg:` para desktop.
7. **El PDF se genera en servidor.** La API route `/api/pdf/[id]` usa `renderToStream()` de @react-pdf/renderer.
8. **RLS activado en Supabase.** No desactivar Row Level Security.
