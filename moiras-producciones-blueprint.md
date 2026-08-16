# Moiras Producciones — Blueprint

> Generado por The Architect el 2026-06-30
> Arquetipo: Marketing Site (primario) + Internal Tool (secundario)
> **Actualizado el 2026-07-18** — ver §17 Estado Real vs Blueprint (el proyecto superó el alcance V1 original; secciones 1-16 quedan como referencia histórica del diseño inicial, no como estado actual)

---

## 17. Estado Real vs Blueprint (actualización 2026-07-18)

El proyecto creció bastante más allá del alcance V1 descrito en las secciones 1-16. El sitio público y el cotizador se construyeron según lo planeado, pero el panel admin se expandió de "CRM liviano" a un ERP/CRM completo con módulos que el blueprint original no contemplaba.

### Módulos construidos, no contemplados en el blueprint original

- **Bodega / Inventario** — `admin/bodega`, movimientos de stock, reservas
- **Personal freelance** — `admin/personal`, documentos, estado de pago
- **Proveedores** — `admin/proveedores`, documentos, RFQs (`admin/rfqs` vía api)
- **Órdenes de compra** — con PDF y flujo por token público
- **Contratos** — generación, firma con OTP por RUT, PDF, envío por token público
- **Propuestas** — historial, decisión del cliente vía token público, PDF
- **Agenda / Proyectos** — `admin/agenda`, `admin/proyectos`, días bloqueados
- **Ficha técnica del evento** — ítems, fotos, editor de plano, exportación PDF
- **WhatsApp** — conversaciones, envío/recepción de mensajes (webhook activo), plantillas
- **Roles y permisos** — matriz recurso×acción configurable (`admin/configuracion/roles`)
- **Configuración del sitio** — logo, textos, tabs (`admin/configuracion/sitio`)
- **Visitantes en vivo** — tracking de visitas en tiempo real (Realtime/Presence)
- **Notificaciones** — campana de notificaciones en tiempo real

### Pendiente confirmado

1. **Facturación — no construida.** Existe como recurso en la matriz de permisos (`src/config/recursos-crm.ts`, grupo "Sistema") pero no hay ni una página, ni ruta API, ni componente bajo ese nombre en todo el proyecto. Es un módulo planeado a nivel de permisos, cero implementado.
2. **Sin tests automatizados.** `package.json` solo tiene `dev/build/start/lint` — sin Vitest ni Playwright pese a que el blueprint original (§13) los pedía para el cotizador.
3. **Falta OG image por defecto** — `public/og-default.jpg` del §15 no existe.
4. **Root del repo con scripts de debug sueltos y no commiteados** (`check-prod*.js`, `debug-prod.js`, `test-*.js`, `simulate-*.mjs`) — de una sesión de investigación de un bug de presencia/realtime (últimos commits tocan `VisitorTracker` y `VisitantesEnVivo`). Revisar si limpiar o si sigue en uso.
5. **Verificación DNS (SPF/DKIM/DMARC para Resend, MX para Zoho)** — no verificable desde el código, pendiente de confirmar en producción.

### WhatsApp — estado real

Contrario a lo asumido, WhatsApp **sí está funcional**: webhook entrante (`api/webhooks/whatsapp`), envío de mensajes desde `admin/whatsapp`, hilos de conversación (`WhatsappHilo.tsx`) y gestor de plantillas (`WhatsappPlantillasManager.tsx`). No es lo que falta — lo que falta es **facturación**.

---

## 1. Visión del Proyecto

### Descripción

Moiras Producciones es una empresa productora de eventos chilena especializada en matrimonios y graduaciones escolares, con servicios adicionales en eventos corporativos, audiovisual, cumpleaños y merchandising. El sitio web es una **vitrina digital profesional con motor de captación de clientes integrado**: su pieza central es un cotizador interactivo guiado (8 pasos) que permite a los clientes potenciales plasmar su visión sin estrés, delegando toda la planificación inicial al equipo.

El sitio tiene naturaleza mixta: la cara pública captura leads y genera confianza en nuevos clientes (mayoría móvil); el panel interno permite al equipo de ventas gestionar esas solicitudes, armar presupuestos formales en PDF y llevar el seguimiento del pipeline comercial.

### Objetivos

- Capturar leads estructurados y detallados a través del cotizador multi-paso
- Generar confianza visual mediante portafolio de referencia filtrable por tipo de evento
- Entregar al equipo un CRM liviano con pipeline de estados y generador de PDF de presupuesto
- Posicionar el sitio en Google Chile para búsquedas de servicios de eventos (matrimonios, graduaciones)

### Métricas de éxito

- Tasa de finalización del cotizador ≥ 40%
- Tiempo de respuesta al lead < 24h (operacional, no técnico)
- Lighthouse Performance score ≥ 85 en móvil
- Sitio indexado con páginas individuales por servicio en < 30 días post-lanzamiento

---

## 2. Stack Tecnológico

| Capa | Tecnología | Por qué |
|------|-----------|---------|
| Framework | Next.js 15 App Router | Une sitio público + CRM admin en un solo proyecto; RSC para SEO perfecto |
| Lenguaje | TypeScript | Tipado en forms, DB schema y API routes evita errores en producción |
| Estilos | Tailwind CSS v4 | Velocidad de desarrollo + mobile-first por defecto |
| Componentes | shadcn/ui | Componentes accesibles y estilizables, no una caja negra |
| Base de datos | Supabase (PostgreSQL) | Auth + DB + Storage en un solo servicio; tier gratuito suficiente para V1 |
| ORM / cliente | Supabase JS Client | Sin capa extra; queries directas con tipos auto-generados |
| Auth | Supabase Auth | Solo para admins; signInWithPassword, sin registro público |
| Email transaccional | Resend | API moderna, deliverability excelente, 3.000 emails/mes gratis |
| PDF | @react-pdf/renderer | Genera PDFs de presupuesto en servidor sin dependencias externas |
| Hosting | Vercel | Hecho por el equipo de Next.js; deploy automático en git push; gratis |
| Package manager | pnpm | Más rápido e eficiente en espacio que npm |
| Correo equipo | Zoho Mail (tier gratuito) | 5 casillas sin costo; dominio propio; independiente de Google/Microsoft |

---

## 3. Estructura de Directorios

```
moiras-producciones/
├── src/
│   ├── app/
│   │   ├── (public)/                        # Grupo de rutas con Header + Footer público
│   │   │   ├── layout.tsx                   # Aplica Header y Footer a todas las rutas públicas
│   │   │   ├── page.tsx                     # Inicio — Hero, servicios, galería preview, CTA
│   │   │   ├── nosotros/
│   │   │   │   └── page.tsx                 # Quiénes somos, historia, valores
│   │   │   ├── servicios/
│   │   │   │   ├── page.tsx                 # Overview de todos los servicios (grid)
│   │   │   │   └── [slug]/
│   │   │   │       └── page.tsx             # Página individual por servicio (generateStaticParams)
│   │   │   ├── portafolio/
│   │   │   │   └── page.tsx                 # Galería filtrable por tipo de evento
│   │   │   ├── contacto/
│   │   │   │   └── page.tsx                 # Formulario + WhatsApp CTA + mapa
│   │   │   └── cotizar/
│   │   │       └── page.tsx                 # Cotizador multi-paso (8 pasos, client component)
│   │   ├── admin/                           # Grupo protegido por middleware
│   │   │   ├── layout.tsx                   # Sidebar admin + verificación de sesión
│   │   │   ├── login/
│   │   │   │   └── page.tsx                 # Login con email/password (Supabase Auth)
│   │   │   ├── page.tsx                     # Dashboard: stats, últimas solicitudes
│   │   │   ├── cotizaciones/
│   │   │   │   ├── page.tsx                 # Lista con filtros de estado, búsqueda, pipeline
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx             # Detalle + items presupuesto + generador PDF
│   │   │   └── portafolio/
│   │   │       └── page.tsx                 # Subir fotos, gestionar galería
│   │   ├── api/
│   │   │   ├── cotizaciones/
│   │   │   │   ├── route.ts                 # POST: guardar lead + email Resend
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts             # PATCH: actualizar estado/notas; GET: detalle
│   │   │   ├── portafolio/
│   │   │   │   └── route.ts                 # POST: subir foto a Supabase Storage
│   │   │   └── pdf/
│   │   │       └── [id]/
│   │   │           └── route.ts             # GET: genera y sirve PDF del presupuesto
│   │   ├── layout.tsx                       # Root layout: fuentes, metadata base, providers
│   │   ├── sitemap.ts                       # Sitemap dinámico (páginas de servicios incluidas)
│   │   └── robots.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx                   # Navegación con mega-menu (desktop) / acordeón (móvil)
│   │   │   ├── MegaMenu.tsx                 # Dropdown animado de Servicios (5 categorías)
│   │   │   ├── MobileMenu.tsx               # Sheet lateral con acordeón de servicios
│   │   │   └── Footer.tsx                   # Info, links, redes sociales, WhatsApp
│   │   ├── home/
│   │   │   ├── Hero.tsx                     # Headline + subtítulo + CTAs + imagen de fondo
│   │   │   ├── ServicesGrid.tsx             # Grid 2x3 de tarjetas de servicio con ícono
│   │   │   ├── HowWeWork.tsx                # Proceso en pasos (1→2→3→4)
│   │   │   ├── GalleryPreview.tsx           # 4 fotos destacadas con link a /portafolio
│   │   │   └── CTABanner.tsx                # Banda de conversión final con CTA cotizar
│   │   ├── servicios/
│   │   │   ├── ServiceHero.tsx              # Hero específico por servicio con imagen
│   │   │   ├── ServiceFeatures.tsx          # Lista de características/incluye
│   │   │   └── ServiceCTA.tsx               # CTA al cotizador contextualizado al servicio
│   │   ├── portafolio/
│   │   │   ├── GalleryGrid.tsx              # Grid masonry responsive
│   │   │   ├── GalleryFilter.tsx            # Botones de filtro por tipo de evento
│   │   │   └── LightboxModal.tsx            # Modal de imagen ampliada
│   │   ├── cotizador/
│   │   │   ├── CotizadorWizard.tsx          # Orquestador: maneja pasos, estado global, submit
│   │   │   ├── StepIndicator.tsx            # Barra de progreso visual (paso X de 8)
│   │   │   └── steps/
│   │   │       ├── StepTipoEvento.tsx       # Paso 1: selección de tipo de evento
│   │   │       ├── StepFechaLugar.tsx       # Paso 2: fecha y lugar del evento
│   │   │       ├── StepAsistentes.tsx       # Paso 3: número de asistentes
│   │   │       ├── StepServicios.tsx        # Paso 4: checklist de servicios requeridos
│   │   │       ├── StepPresupuesto.tsx      # Paso 5: rango de presupuesto estimado (CLP)
│   │   │       ├── StepDescripcion.tsx      # Paso 6: descripción libre del evento
│   │   │       ├── StepComoNosConociste.tsx # Paso 7: canal de origen
│   │   │       └── StepContacto.tsx         # Paso 8: nombre, email, teléfono, empresa
│   │   ├── admin/
│   │   │   ├── CotizacionesTable.tsx        # Tabla con filtros, badges de estado, acciones
│   │   │   ├── StatusBadge.tsx              # Badge con color según estado del pipeline
│   │   │   ├── StatusSelector.tsx           # Dropdown para cambiar estado desde detalle
│   │   │   ├── PresupuestoBuilder.tsx       # CRUD de items del presupuesto (descripción, precio)
│   │   │   ├── PDFPreview.tsx               # Iframe/embed del PDF generado
│   │   │   └── PortafolioUploader.tsx       # Drag & drop de imágenes con Supabase Storage
│   │   └── ui/                             # Componentes shadcn (auto-generados con CLI)
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                    # createBrowserClient (uso en 'use client')
│   │   │   ├── server.ts                    # createServerClient (uso en RSC, Route Handlers)
│   │   │   └── middleware.ts                # Helper para middleware.ts
│   │   ├── resend.ts                        # Cliente Resend + plantillas de email
│   │   ├── pdf.tsx                          # Documento react-pdf del presupuesto
│   │   └── utils.ts                         # cn(), formatCLP(), formatDate(), etc.
│   ├── types/
│   │   ├── database.types.ts                # Auto-generado por Supabase CLI
│   │   ├── cotizacion.ts                    # Tipos para el wizard y el CRM
│   │   └── portafolio.ts
│   ├── config/
│   │   └── servicios.ts                     # Datos estáticos: slug, título, desc, imagen por servicio
│   └── middleware.ts                         # Protege /admin/* → redirige a /admin/login
├── public/
│   ├── logo.svg
│   ├── og-default.jpg                       # OG image por defecto 1200x630
│   └── whatsapp-icon.svg
├── .env.local                               # Nunca commitear — listado en .gitignore
├── .env.example                             # Plantilla de variables (sin valores)
├── next.config.ts
├── tailwind.config.ts
├── components.json                          # Configuración shadcn
├── .gitignore
└── CLAUDE.md
```

---

## 4. Modelo de Datos

### Entidades

**cotizaciones** — Lead capturado por el cotizador

| Campo | Tipo | Notas |
|-------|------|-------|
| id | UUID PK | gen_random_uuid() |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |
| tipo_evento | TEXT | 'matrimonio' \| 'graduacion' \| 'corporativo' \| 'cumpleanos' \| 'audiovisual' \| 'otro' |
| fecha_evento | DATE | Puede ser NULL si aún no saben la fecha |
| lugar_evento | TEXT | Nombre del recinto |
| ciudad | TEXT | Ciudad del evento |
| num_asistentes | INTEGER | Número aproximado |
| servicios | TEXT[] | ['decoracion', 'catering', 'fotografia', 'video', 'audio', 'animacion', 'torta', 'otro'] |
| presupuesto_min | INTEGER | En CLP |
| presupuesto_max | INTEGER | En CLP |
| descripcion | TEXT | Descripción libre del evento |
| como_nos_conocio | TEXT | 'instagram' \| 'google' \| 'recomendacion' \| 'otro' |
| nombre | TEXT NOT NULL | Nombre del contacto |
| email | TEXT NOT NULL | Email del contacto |
| telefono | TEXT | Teléfono con código país |
| empresa | TEXT | Opcional — para eventos corporativos |
| estado | TEXT | DEFAULT 'nueva'; CHECK constraint (ver abajo) |
| notas_internas | TEXT | Notas privadas del equipo |
| assigned_to | UUID | FK → auth.users(id); ejecutivo asignado |
| updated_at | TIMESTAMPTZ | DEFAULT NOW(); actualizar en cada PATCH |

**presupuesto_items** — Líneas del presupuesto formal generado por admin

| Campo | Tipo | Notas |
|-------|------|-------|
| id | UUID PK | gen_random_uuid() |
| cotizacion_id | UUID FK | → cotizaciones(id) ON DELETE CASCADE |
| descripcion | TEXT NOT NULL | Ej: "Decoración floral arco entrada" |
| cantidad | INTEGER | DEFAULT 1 |
| precio_unitario | INTEGER NOT NULL | En CLP |
| categoria | TEXT | 'decoracion' \| 'catering' \| 'produccion' \| 'audiovisual' \| 'otro' |
| orden | INTEGER | Para reordenar ítems en el PDF |

**portafolio** — Fotos y videos de referencia

| Campo | Tipo | Notas |
|-------|------|-------|
| id | UUID PK | gen_random_uuid() |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |
| titulo | TEXT | Nombre del evento (opcional) |
| tipo_evento | TEXT NOT NULL | Mismo enum que cotizaciones |
| fecha_evento | DATE | Opcional |
| storage_path | TEXT NOT NULL | Path en bucket Supabase Storage |
| url | TEXT NOT NULL | URL pública firmada o pública del archivo |
| es_video | BOOLEAN | DEFAULT FALSE |
| destacada | BOOLEAN | DEFAULT FALSE — aparece en GalleryPreview del home |
| orden | INTEGER | DEFAULT 0 |

### Relaciones

- `cotizaciones` 1→N `presupuesto_items` (cascade delete)
- `cotizaciones` N→1 `auth.users` (assigned_to, nullable)
- `portafolio` es independiente (no relacionada a cotizaciones)

### Schema SQL

```sql
-- =============================================
-- MOIRAS PRODUCCIONES — DATABASE SCHEMA
-- Ejecutar en Supabase SQL Editor
-- =============================================

CREATE TABLE cotizaciones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- Datos del evento
  tipo_evento TEXT NOT NULL,
  fecha_evento DATE,
  lugar_evento TEXT,
  ciudad TEXT,
  num_asistentes INTEGER,
  servicios TEXT[] DEFAULT '{}',
  presupuesto_min INTEGER,
  presupuesto_max INTEGER,
  descripcion TEXT,
  como_nos_conocio TEXT,

  -- Datos de contacto
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  telefono TEXT,
  empresa TEXT,

  -- CRM admin
  estado TEXT DEFAULT 'nueva' NOT NULL
    CHECK (estado IN ('nueva', 'en_revision', 'cotizacion_enviada', 'ganada', 'perdida')),
  notas_internas TEXT,
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE TABLE presupuesto_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cotizacion_id UUID NOT NULL REFERENCES cotizaciones(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  cantidad INTEGER DEFAULT 1 NOT NULL,
  precio_unitario INTEGER NOT NULL,
  categoria TEXT DEFAULT 'otro',
  orden INTEGER DEFAULT 0 NOT NULL
);

CREATE TABLE portafolio (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  titulo TEXT,
  tipo_evento TEXT NOT NULL,
  fecha_evento DATE,
  storage_path TEXT NOT NULL,
  url TEXT NOT NULL,
  es_video BOOLEAN DEFAULT FALSE NOT NULL,
  destacada BOOLEAN DEFAULT FALSE NOT NULL,
  orden INTEGER DEFAULT 0 NOT NULL
);

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cotizaciones_updated_at
  BEFORE UPDATE ON cotizaciones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- RLS: solo admins autenticados pueden ver cotizaciones y portafolio en admin
ALTER TABLE cotizaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE presupuesto_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE portafolio ENABLE ROW LEVEL SECURITY;

-- Política: admins autenticados leen y escriben todo
CREATE POLICY "Admins leen cotizaciones"
  ON cotizaciones FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Admins leen presupuesto_items"
  ON presupuesto_items FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Admins gestionan portafolio"
  ON portafolio FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

-- Política: anónimos pueden INSERT en cotizaciones (desde el cotizador público)
CREATE POLICY "Público puede crear cotizacion"
  ON cotizaciones FOR INSERT
  TO anon
  WITH CHECK (true);

-- Política: portafolio público solo lectura
CREATE POLICY "Público lee portafolio"
  ON portafolio FOR SELECT
  TO anon
  USING (true);
```

---

## 5. API Routes

### Resumen de endpoints

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | /api/cotizaciones | Guardar nuevo lead + enviar emails Resend | No (público) |
| GET | /api/cotizaciones/[id] | Obtener detalle de una cotización | Sí (admin) |
| PATCH | /api/cotizaciones/[id] | Actualizar estado, notas, assigned_to | Sí (admin) |
| POST | /api/portafolio | Subir imagen a Supabase Storage | Sí (admin) |
| GET | /api/pdf/[id] | Generar y servir PDF del presupuesto | Sí (admin) |

### Detalle de endpoints críticos

**POST /api/cotizaciones**

```typescript
// Request body (FormData o JSON)
{
  tipo_evento: string          // requerido
  fecha_evento?: string        // ISO date
  lugar_evento?: string
  ciudad?: string
  num_asistentes?: number
  servicios?: string[]
  presupuesto_min?: number
  presupuesto_max?: number
  descripcion?: string
  como_nos_conocio?: string
  nombre: string               // requerido
  email: string                // requerido, formato email
  telefono?: string
  empresa?: string
}

// Response 201
{ id: string, message: "Solicitud recibida" }

// Response 400
{ error: "Validación fallida", details: ZodError }
```

Lógica: Validar con Zod → INSERT en Supabase → enviar email equipo (Resend) → enviar confirmación cliente (Resend) → retornar 201.

**GET /api/pdf/[id]**

Verifica sesión admin → busca cotización + presupuesto_items → renderiza documento @react-pdf/renderer → retorna Response con Content-Type: application/pdf y Content-Disposition: attachment.

---

## 6. Arquitectura Frontend

### Páginas y rutas

| Ruta | Componente | Descripción |
|------|-----------|-------------|
| `/` | HomePage | Hero + servicios grid + how it works + galería preview + CTA |
| `/nosotros` | NosotrosPage | Historia, misión, valores del equipo |
| `/servicios` | ServiciosPage | Overview grid de 5 categorías de servicio |
| `/servicios/matrimonios` | ServicioPage | Página dedicada a matrimonios |
| `/servicios/graduaciones` | ServicioPage | Página dedicada a graduaciones |
| `/servicios/corporativos` | ServicioPage | Eventos corporativos |
| `/servicios/audiovisual` | ServicioPage | Producción audiovisual |
| `/servicios/merchandising` | ServicioPage | Merchandising personalizado |
| `/portafolio` | PortafolioPage | Galería filtrable por tipo de evento |
| `/contacto` | ContactoPage | Formulario + WhatsApp + info |
| `/cotizar` | CotizarPage | Wizard de 8 pasos (client component) |
| `/admin` | AdminDashboard | Stats + últimas cotizaciones |
| `/admin/login` | AdminLogin | Login Supabase Auth |
| `/admin/cotizaciones` | CotizacionesPage | Tabla/pipeline con filtros |
| `/admin/cotizaciones/[id]` | CotizacionDetalle | Datos + builder presupuesto + PDF |
| `/admin/portafolio` | AdminPortafolioPage | Upload + gestión de galería |

### Jerarquía de componentes (páginas clave)

**Inicio (`/`)**
```
RootLayout
  └── PublicLayout (Header + Footer)
        └── HomePage
              ├── Hero (full-width, imagen fondo, CTAs)
              ├── ServicesGrid (6 cards con link a /servicios/[slug])
              ├── HowWeWork (steps 1-4 con iconos)
              ├── GalleryPreview (4 fotos destacadas de Supabase)
              └── CTABanner (fondo coloreado, botón cotizar)
```

**Cotizador (`/cotizar`)**
```
PublicLayout
  └── CotizarPage (server — solo pasa datos iniciales)
        └── CotizadorWizard (client — "use client")
              ├── StepIndicator
              └── [StepTipoEvento | StepFechaLugar | ... | StepContacto]
                    (condicional por paso activo)
```

**Admin cotización (`/admin/cotizaciones/[id]`)**
```
AdminLayout (sidebar)
  └── CotizacionDetallePage
        ├── DatosCotizacion (read-only, datos del formulario)
        ├── StatusSelector (cambia estado pipeline)
        ├── NotasInternas (textarea con autoguardado)
        ├── PresupuestoBuilder (CRUD ítems, total calculado)
        └── PDFPreview + DescargaPDFButton
```

### Gestión de estado

- **Server Components por defecto**: consultas a Supabase directas, sin useEffect
- **Client Components solo cuando necesario**: cotizador wizard, galería filter, formularios interactivos, admin table con filtros
- **No hay gestión de estado global** (no Redux, no Zustand): el cotizador usa useState local en CotizadorWizard + localStorage para persistencia
- **Mutaciones en admin**: fetch POST/PATCH directos a API routes, con router.refresh() para revalidar datos del Server Component padre
- **Caché**: fetch con `cache: 'no-store'` en admin (datos en tiempo real); portafolio con revalidateTag para invalidar en upload

---

## 7. Sistema de Diseño

### Paleta de colores

| Rol | Hex | Uso |
|-----|-----|-----|
| Primary | `#DB2777` | Botones CTA, links, acentos principales |
| Primary Foreground | `#FFFFFF` | Texto sobre fondo primary |
| Secondary | `#F472B6` | Hover states, acentos suaves |
| Accent | `#A16207` | Detalles dorados (precios, badges premium) |
| Background | `#FDF2F8` | Fondo general del sitio |
| Foreground | `#831843` | Texto principal |
| Card | `#FFFFFF` | Fondo de tarjetas |
| Card Foreground | `#1C0A11` | Texto en tarjetas |
| Muted | `#F0EDF4` | Fondos alternativos, secciones con contraste leve |
| Muted Foreground | `#9D6A7A` | Texto secundario, subtítulos |
| Border | `#FBCFE8` | Bordes de inputs y divisores |
| Destructive | `#DC2626` | Errores, acciones de eliminación |
| Success | `#16A34A` | Confirmaciones, estado "Ganada" |
| Ring | `#DB2777` | Focus rings de accesibilidad |

### Variables CSS (`globals.css`)

```css
@layer base {
  :root {
    --primary: 336 72% 52%;            /* #DB2777 */
    --primary-foreground: 0 0% 100%;
    --secondary: 330 83% 71%;          /* #F472B6 */
    --secondary-foreground: 336 72% 25%;
    --accent: 36 72% 30%;              /* #A16207 */
    --accent-foreground: 0 0% 100%;
    --background: 330 100% 97%;        /* #FDF2F8 */
    --foreground: 336 72% 25%;         /* #831843 */
    --card: 0 0% 100%;
    --card-foreground: 336 80% 8%;     /* #1C0A11 */
    --muted: 280 30% 95%;              /* #F0EDF4 */
    --muted-foreground: 336 25% 54%;   /* #9D6A7A */
    --border: 330 83% 90%;             /* #FBCFE8 */
    --destructive: 0 72% 51%;          /* #DC2626 */
    --ring: 336 72% 52%;
    --radius: 0.5rem;
  }
}
```

### Tipografía

| Rol | Fuente | Peso | Uso |
|-----|--------|------|-----|
| Headings (H1–H3) | Playfair Display | 700 | Títulos de sección, hero headline |
| Subheadings (H4–H6) | Plus Jakarta Sans | 600 | Labels, subtítulos, tarjetas |
| Body | Plus Jakarta Sans | 400 | Párrafos, UI general |
| Decorativa | Great Vibes | 400 | Solo tagline del logo/marca |
| Mono | Geist Mono | 400 | Precios con formato especial |

```typescript
// En src/app/layout.tsx
import { Playfair_Display, Plus_Jakarta_Sans, Great_Vibes } from 'next/font/google'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  weight: ['400', '700'],
})

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  weight: ['400', '500', '600', '700'],
})

const greatVibes = Great_Vibes({
  subsets: ['latin'],
  variable: '--font-great-vibes',
  weight: ['400'],
})
```

### Espaciado y layout

- **Base**: 4px — escala: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128
- **Border radius**: 8px default (`rounded-lg`), 12px cards (`rounded-xl`), 4px inputs (`rounded`)
- **Max width**: 1280px (`max-w-7xl`)
- **Container padding**: 24px móvil, 48px tablet, 96px desktop
- **Breakpoints**: sm (640), md (768), lg (1024), xl (1280)

### Estilo de componentes

- Sombras sutiles: `shadow-sm` default, `shadow-md` en hover de cards
- Animaciones: 200ms ease-in-out para hover, 300ms para modals y mega-menu
- Header con `backdrop-blur-sm` y fondo semitransparente al hacer scroll
- Imágenes: siempre `next/image` con `object-cover`; esquinas redondeadas `rounded-xl`
- Botones primarios: fondo `primary`, texto blanco, hover oscurece 10%
- Botones secundarios: borde `primary`, texto `primary`, hover fondo `primary/10`

---

## 8. Autenticación y Autorización

### Flujo de auth (solo admins)

```
1. Admin accede a /admin/cualquier-ruta
2. middleware.ts detecta que no hay sesión → redirect a /admin/login
3. Admin introduce email + contraseña en LoginPage
4. supabase.auth.signInWithPassword() → cookie de sesión
5. Redirect a /admin (dashboard)
6. Al expirar sesión → middleware detecta → redirect a /admin/login
```

**No hay registro público.** El usuario admin se crea manualmente desde el Dashboard de Supabase → Authentication → Users → Invite user (o Add user).

### Rutas protegidas

| Ruta | Acceso |
|------|--------|
| `/` y todas las públicas | Público sin auth |
| `/cotizar` | Público (submit crea lead anónimamente) |
| `/admin/*` | Solo sesión Supabase Auth activa |
| `/api/cotizaciones` POST | Público (con validación Zod) |
| `/api/cotizaciones/[id]` GET/PATCH | Solo admin autenticado |
| `/api/portafolio` POST | Solo admin autenticado |
| `/api/pdf/[id]` GET | Solo admin autenticado |

### middleware.ts

```typescript
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Solo protege rutas /admin excepto /admin/login
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    // Verificar sesión con Supabase SSR
    const response = NextResponse.next()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { cookies: { /* getAll / setAll */ } }
    )
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
```

### Roles

| Rol | Permisos |
|-----|----------|
| Admin autenticado | Leer/escribir cotizaciones, items, portafolio; generar PDFs |
| Anónimo (público) | Solo INSERT en cotizaciones; SELECT en portafolio |

---

## 9. Orden de Construcción

**Paso 1: Scaffolding del proyecto**

```bash
pnpm create next-app@latest moiras-producciones \
  --typescript --tailwind --app --src-dir --import-alias "@/*"
cd moiras-producciones

# Dependencias de producción
pnpm add @supabase/supabase-js @supabase/ssr resend @react-pdf/renderer
pnpm add react-hook-form @hookform/resolvers zod
pnpm add lucide-react clsx tailwind-merge class-variance-authority

# Instalar shadcn/ui (responder: New York, CSS vars: sí, baseColor: neutral)
pnpm dlx shadcn@latest init

# Componentes shadcn necesarios
pnpm dlx shadcn@latest add button card badge input textarea select label
pnpm dlx shadcn@latest add dialog dropdown-menu navigation-menu separator
pnpm dlx shadcn@latest add toast form sheet tabs progress
```

Crear `.env.local` y `.env.example` con las variables del Paso 10. Agregar `.env.local` al `.gitignore`.

---

**Paso 2: Configurar Supabase**

1. Crear cuenta en supabase.com → New Project → región: South America (São Paulo)
2. En SQL Editor: ejecutar todo el schema del §4 (CREATE TABLE + políticas RLS)
3. En Storage: crear bucket `portafolio` con acceso público (Public bucket)
4. En Authentication → Settings: deshabilitar "Enable email confirmations" para admins
5. En Authentication → Users: crear usuario admin con email + contraseña
6. Copiar `Project URL` y `anon public key` al `.env.local`
7. Opcional: instalar Supabase CLI y ejecutar `supabase gen types typescript --project-id <id> > src/types/database.types.ts`

---

**Paso 3: Sistema de diseño**

1. Actualizar `src/app/globals.css` con las variables CSS del §7
2. En `src/app/layout.tsx`: importar fuentes con `next/font/google` (Playfair Display, Plus Jakarta Sans, Great Vibes); asignar variables CSS `--font-playfair`, `--font-jakarta`, `--font-great-vibes`
3. Actualizar `tailwind.config.ts`:
   - Mapear los colores del design system usando `hsl(var(--primary))` etc.
   - Agregar `fontFamily: { heading: ['var(--font-playfair)'], sans: ['var(--font-jakarta)'], decorative: ['var(--font-great-vibes)'] }`
4. Actualizar `components.json` para que shadcn use los tokens de color correctos
5. Crear `src/lib/utils.ts` con la función `cn()` (tailwind-merge + clsx)

---

**Paso 4: Layout base y navegación**

1. Crear `src/app/(public)/layout.tsx` con `<Header />` y `<Footer />`
2. Construir `Header.tsx`:
   - Desktop: logo izq + nav links + mega-menu en Servicios (NavigationMenu de shadcn) + CTA "Cotizar" der
   - Móvil: hamburger → `Sheet` lateral con acordeón de servicios
   - Scroll behavior: fondo transparente → backdrop-blur al scrollear
3. Construir `Footer.tsx`: logo, descripción, columnas de links, redes sociales, WhatsApp botón, copyright
4. Crear `src/config/servicios.ts` con array de objetos `{ slug, titulo, descripcion, icono, imagenCover }` para las 5 categorías
5. Crear `src/app/admin/layout.tsx` con sidebar (links a dashboard, cotizaciones, portafolio) + logout button

---

**Paso 5: Middleware de autenticación + Admin Login**

1. Crear `src/lib/supabase/client.ts` (createBrowserClient) y `src/lib/supabase/server.ts` (createServerClient con cookies)
2. Crear `src/middleware.ts` con la lógica del §8
3. Crear `src/app/admin/login/page.tsx`: formulario email + password, llama `supabase.auth.signInWithPassword()`, redirect a `/admin` si OK
4. Verificar que `/admin` redirige a `/admin/login` sin sesión y que el login funciona

---

**Paso 6: Página de Inicio**

Construir sección por sección usando `/frontend-design` para cada una:

1. `Hero.tsx` — Headline principal ("Hacemos realidad tu evento"), subtítulo, 2 CTAs (Cotizar + WhatsApp), imagen de fondo de boda/graduación de alta calidad (placeholder Unsplash hasta tener fotos propias)
2. `ServicesGrid.tsx` — 6 cards (Matrimonios, Graduaciones, Corporativos, Audiovisual, Cumpleaños, Merchandising) con ícono Lucide y link a `/servicios/[slug]`
3. `HowWeWork.tsx` — 4 pasos: "Cuéntanos tu sueño" → "Cotizamos a tu medida" → "Coordinamos todo" → "Tú solo disfruta"
4. `GalleryPreview.tsx` — Fetch de 4 fotos con `destacada: true` desde Supabase; grid 2x2; link a `/portafolio`
5. `CTABanner.tsx` — Fondo primary, texto blanco, botón "Solicitar cotización gratis"

---

**Paso 7: Nosotros y Contacto**

1. `/nosotros/page.tsx`: historia de la empresa, misión, valores (contenido estático hardcodeado en el componente)
2. `/contacto/page.tsx`:
   - Formulario simple (nombre, email, mensaje) → POST a Resend directamente vía Server Action
   - Botón WhatsApp prominente con número configurable
   - Información: email, teléfono, ciudad, horarios de atención

---

**Paso 8: Páginas de Servicios**

1. `/servicios/page.tsx` — Server Component: mapea `config/servicios.ts` y renderiza grid de 5 cards
2. `/servicios/[slug]/page.tsx` — Server Component con `generateStaticParams()` leyendo slugs de `config/servicios.ts`; renderiza `ServiceHero`, `ServiceFeatures`, `ServiceCTA`
3. Cada servicio tiene: hero con imagen de cover, lista de qué incluye, galería de 3 fotos del tipo de evento, CTA al cotizador pre-seleccionando ese tipo de evento (query param `?tipo=matrimonio`)
4. El cotizador debe leer el query param para preseleccionar el tipo de evento en el Paso 1

---

**Paso 9: Portafolio**

1. `/portafolio/page.tsx` — Server Component: fetch de todas las fotos de Supabase (tabla `portafolio`)
2. `GalleryFilter.tsx` — Client Component: botones "Todos | Matrimonios | Graduaciones | ..." con estado local `selectedFilter`; filtra el array de fotos pasado como prop
3. `GalleryGrid.tsx` — CSS Grid masonry o CSS columns; `next/image` siempre; hover overlay con tipo de evento
4. `LightboxModal.tsx` — Dialog de shadcn con imagen ampliada, título, tipo de evento

---

**Paso 10: Cotizador Multi-paso**

1. `/cotizar/page.tsx` — Server Component liviano, pasa query param `tipo` a `CotizadorWizard`
2. `CotizadorWizard.tsx` — "use client"; estado con `useState<FormData>` y `useState<number>` para el paso actual; persiste en `localStorage` (key: `cotizador_draft`) para no perder si recargan
3. `StepIndicator.tsx` — Barra de progreso (`paso X de 8`) con steps numerados y coloreados
4. 8 componentes de paso, cada uno con su propio `useForm` (react-hook-form) y schema Zod:
   - **Paso 1**: Radio/cards visuales por tipo de evento (iconos grandes)
   - **Paso 2**: DatePicker + Input texto para lugar + select ciudad
   - **Paso 3**: Slider o input numérico de asistentes con rangos (50-100, 100-200, 200-500, +500)
   - **Paso 4**: Checkbox grid de servicios (Decoración, Catering, Fotografía, Video, Audio, Animación, Torta, Otro)
   - **Paso 5**: Dual range slider de presupuesto en CLP (min/max); mostrar en formato "$1.500.000"
   - **Paso 6**: Textarea grande "Describe tu evento ideal" con contador de caracteres
   - **Paso 7**: Radio/select de canal (Instagram, Google, Recomendación, Otro)
   - **Paso 8**: Inputs nombre, email, teléfono, empresa (opcional); checkbox aceptar términos
5. Submit final del Paso 8: POST a `/api/cotizaciones`; mostrar pantalla de éxito con instrucciones de próximos pasos y CTA WhatsApp; limpiar localStorage

---

**Paso 11: API Routes y Emails**

1. `src/app/api/cotizaciones/route.ts` — POST handler:
   ```
   - Parsear body con Zod (schema completo de cotizacion)
   - Insertar en Supabase (cliente server)
   - Enviar email al equipo con Resend (HTML con tabla de datos del lead)
   - Enviar email de confirmación al cliente (texto amigable)
   - Retornar { id, message } 201
   ```
2. `src/lib/resend.ts` — Instanciar cliente Resend; dos funciones:
   - `enviarEmailEquipo(cotizacion)` — HTML con todos los datos formateados
   - `enviarConfirmacionCliente(email, nombre)` — Email de bienvenida
3. `src/app/api/cotizaciones/[id]/route.ts`:
   - GET: verificar auth → retornar cotización + items
   - PATCH: verificar auth → actualizar estado/notas/assigned_to

---

**Paso 12: Admin — Dashboard y Lista de Cotizaciones**

1. `/admin/page.tsx` — Stats: total cotizaciones, por estado (usando COUNT en Supabase), últimas 5 solicitudes
2. `/admin/cotizaciones/page.tsx`:
   - Server Component: fetch de todas las cotizaciones ordenadas por `created_at DESC`
   - `CotizacionesTable.tsx` (client): tabla con columnas: fecha, nombre, tipo evento, estado (badge), acciones
   - Filtro por estado (tabs: Todas, Nuevas, En revisión, Enviadas, Ganadas, Perdidas)
   - Búsqueda por nombre o email
   - Click en fila → navega a `/admin/cotizaciones/[id]`
3. `StatusBadge.tsx` — Badge con color semántico: Nueva=blue, En revisión=yellow, Enviada=purple, Ganada=green, Perdida=gray

---

**Paso 13: Admin — Detalle de Cotización y PDF**

1. `/admin/cotizaciones/[id]/page.tsx` — Server Component: fetch cotización + presupuesto_items
2. Mostrar todos los datos del formulario en paneles read-only colapsables
3. `StatusSelector.tsx` — Dropdown para cambiar estado; PATCH a `/api/cotizaciones/[id]` + router.refresh()
4. `NotasInternas.tsx` — Textarea con guardado automático (debounce 1s) via PATCH
5. `PresupuestoBuilder.tsx` — CRUD de items:
   - Tabla con columnas: descripción, cantidad, precio unitario, subtotal, categoría
   - Botón "Agregar ítem" abre formulario inline
   - Total calculado en tiempo real en el footer de la tabla
   - POST/DELETE a Supabase directo (Server Actions)
6. `src/lib/pdf.tsx` — Documento @react-pdf/renderer:
   - Header con logo de Moiras Producciones
   - Datos del cliente y del evento
   - Tabla de ítems con precio unitario, cantidad, subtotal
   - Total general en negrita
   - Pie de página con datos de contacto
7. `/api/pdf/[id]/route.ts`:
   - GET: verificar auth → fetch datos → `renderToStream()` → Response con Content-Type: application/pdf
8. Botón "Descargar PDF" → fetch a `/api/pdf/[id]` → blob → descarga

---

**Paso 14: Admin — Gestión de Portafolio**

1. `/admin/portafolio/page.tsx` — Server Component: fetch tabla portafolio ordenada
2. `PortafolioUploader.tsx` — Client Component:
   - Input file múltiple (o drag & drop con react-dropzone)
   - Upload a Supabase Storage bucket `portafolio` vía `supabase.storage.from('portafolio').upload()`
   - Guardar URL + metadata en tabla `portafolio`
   - Campos: tipo_evento (select), titulo (opcional), destacada (checkbox)
3. Grid de fotos existentes con botones: marcar destacada, cambiar orden, eliminar (DELETE de Storage + DELETE de tabla)

---

**Paso 15: SEO y Optimización**

1. Metadata dinámica en cada página: `export const metadata: Metadata` con title, description, openGraph, twitter
2. `src/app/sitemap.ts` — genera sitemap con rutas estáticas + rutas dinámicas de servicios
3. `src/app/robots.ts` — allows Googlebot, disallows /admin/
4. JSON-LD en Inicio y páginas de servicios:
   ```json
   { "@type": "EventPlanner", "name": "Moiras Producciones", "url": "...", "areaServed": "CL" }
   ```
5. OG image default en `public/og-default.jpg` (1200x630)
6. Usar `/seo-audit` skill para auditoría completa post-construcción

---

**Paso 16: Deploy a Vercel**

1. `pnpm run build` — verificar 0 errores TypeScript y 0 warnings críticos
2. Crear repositorio en GitHub; push del código
3. Crear cuenta en vercel.com → New Project → conectar repositorio
4. En Vercel Settings → Environment Variables: agregar todas las variables de `.env.example`
5. Deploy automático se activa; verificar build exitoso en Vercel Dashboard
6. Configurar dominio personalizado: Settings → Domains → agregar dominio .cl
7. Actualizar DNS del registrador: agregar CNAME `www` → `cname.vercel-dns.com` (o A record para apex)
8. Configurar Zoho Mail: crear cuenta Zoho → verificar dominio → agregar registros MX del dominio
9. Verificar: sitio en producción, formulario cotizador, emails Resend, admin login, PDF generation

---

## 10. Configuración del Entorno

### Prerrequisitos

- Node.js ≥ 20.0.0 (LTS)
- pnpm ≥ 9.0.0
- Cuenta Supabase (gratuita)
- Cuenta Resend (gratuita — 3.000 emails/mes)
- Cuenta Vercel (gratuita)
- Cuenta Zoho Mail (gratuita — 5 casillas)

### Variables de entorno

| Variable | Descripción | Dónde obtener |
|----------|-------------|---------------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase | Supabase Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública anon | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave server (solo en servidor) | Supabase Dashboard → Settings → API |
| `RESEND_API_KEY` | API key de Resend | resend.com → API Keys |
| `RESEND_FROM_EMAIL` | Email remitente | Ej: `noreply@moirasproductions.cl` (requiere dominio verificado en Resend) |
| `EMAIL_EQUIPO` | Destinatario de leads | Ej: `ventas@moirasproductions.cl` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Número WhatsApp con código país | Ej: `56912345678` |
| `NEXT_PUBLIC_SITE_URL` | URL base del sitio | `https://moirasproductions.cl` |

### Comandos de setup inicial

```bash
# 1. Clonar e instalar
git clone <repo-url>
cd moiras-producciones
pnpm install

# 2. Variables de entorno
cp .env.example .env.local
# Editar .env.local con los valores reales

# 3. Generar tipos de Supabase (opcional pero recomendado)
pnpm dlx supabase gen types typescript \
  --project-id <supabase-project-id> \
  > src/types/database.types.ts

# 4. Servidor de desarrollo
pnpm dev
# Abrir http://localhost:3000
```

---

## 11. Dependencias

### Producción

| Paquete | Propósito |
|---------|-----------|
| `next` | Framework principal (v15) |
| `react`, `react-dom` | Librería UI |
| `typescript` | Tipado estático |
| `@supabase/supabase-js` | Cliente Supabase para DB, Auth, Storage |
| `@supabase/ssr` | Supabase con cookies para SSR/middleware |
| `resend` | Envío de emails transaccionales |
| `@react-pdf/renderer` | Generación de PDFs en servidor |
| `react-hook-form` | Manejo de formularios (cotizador) |
| `@hookform/resolvers` | Integración react-hook-form con Zod |
| `zod` | Validación de schemas (forms y API) |
| `lucide-react` | Iconos |
| `clsx` | Condicionales de clases CSS |
| `tailwind-merge` | Merge sin conflictos de clases Tailwind |
| `class-variance-authority` | Variantes tipadas de componentes |

### Dev

| Paquete | Propósito |
|---------|-----------|
| `@types/node`, `@types/react` | Tipos TypeScript |
| `eslint`, `eslint-config-next` | Linting |
| `prettier` | Formateo de código |
| `@playwright/test` | Tests E2E (opcional en V1) |

---

## 12. Estrategia de Deploy

### Hosting

**Vercel** — Plataforma de deploy para Next.js, hecha por el equipo de Next.js.
- Deploy automático en cada push a `main`
- Preview deployments para cada PR
- CDN global con edge network
- SSL automático
- Tier gratuito suficiente para V1 (100GB bandwidth/mes)

### CI/CD

```
git push main
  → Vercel detecta cambios
  → pnpm install → pnpm build → TypeScript check
  → Deploy automático a producción
  → URL de producción activa en < 2 minutos
```

No hay GitHub Actions necesario en V1 — Vercel maneja todo.

### Dominio y DNS

```
Dominio .cl registrado en NIC.cl o registrador de elección
  ├── A record: @ → 76.76.21.21 (Vercel IP)
  ├── CNAME: www → cname.vercel-dns.com
  └── MX records → mx.zoho.com (prioridad 10, 20 según Zoho instrucciones)
```

Para Resend (emails transaccionales), verificar el dominio agregando los registros DNS que Resend indica (SPF, DKIM, DMARC). Sin esto, los emails pueden ir a spam.

### Entornos

| Entorno | Rama | URL |
|---------|------|-----|
| Producción | `main` | `https://moirasproductions.cl` |
| Preview | Cualquier PR | `https://moiras-<hash>.vercel.app` |
| Desarrollo | local | `http://localhost:3000` |

Usar el mismo proyecto Supabase para dev y prod en V1 (la empresa es nueva, no hay datos críticos que separar). Crear proyecto Supabase separado si el volumen crece.

---

## 13. Estrategia de Testing

### Tests unitarios

No son prioritarios en V1. Si se agregan, usar **Vitest** (ya integrado bien con Next.js) para:
- Funciones de utilidad (`formatCLP`, `formatDate`)
- Schema Zod del cotizador (validaciones de cada paso)

### Tests de integración

Probar los route handlers críticos manualmente con Thunder Client o curl:
- POST `/api/cotizaciones` con body válido → verificar insert en Supabase + emails Resend
- POST `/api/cotizaciones` con body inválido → verificar 400 con error Zod
- GET `/api/pdf/[id]` sin auth → verificar 401

### Tests E2E

Usar **Playwright** con `/playwright-cli` skill para el flujo crítico:
```
1. Abrir /cotizar
2. Completar los 8 pasos con datos válidos
3. Verificar pantalla de éxito
4. Verificar que el lead aparece en /admin/cotizaciones
5. Verificar que se recibió el email (mock o Resend sandbox)
```

Ejecutar E2E antes de cada release mayor, no en cada push.

---

## 14. Skills a Usar Durante la Construcción

| Skill | Cuándo usar | Para qué |
|-------|-------------|----------|
| `/frontend-design` | Pasos 6, 7, 8, 9, 10, 12, 13 | Construir cada sección y página con UI distintiva y de producción |
| `/shadcn-ui` | Paso 1 (setup) y a lo largo | Instalar y personalizar componentes shadcn correctamente |
| `/seo-audit` | Paso 15 | Auditar SEO completa antes del deploy |
| `/playwright-cli` | Paso 13 (testing) | Automatizar el flujo del cotizador para tests E2E |
| `/humanizer` | En todo el copy del sitio | Hacer el copy de marketing (Hero, Nosotros, Servicios) más humano y menos genérico |

---

## 15. CLAUDE.md para el Proyecto

```markdown
# Moiras Producciones

Sitio web de producción de eventos chilena: vitrina pública con cotizador multi-paso (8 pasos) + panel CRM admin con pipeline de leads y generador de PDFs de presupuesto.

## Comandos

- `pnpm dev` — Servidor de desarrollo (http://localhost:3000)
- `pnpm build` — Build de producción (verificar TypeScript sin errores)
- `pnpm lint` — ESLint
- `pnpm test` — Vitest (si aplica)

## Stack

Next.js 15 App Router + TypeScript + Tailwind CSS v4 + shadcn/ui + Supabase (DB/Auth/Storage) + Resend (emails) + @react-pdf/renderer + Vercel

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

1. **Server Components por defecto.** Solo agregar `"use client"` cuando el componente necesita: useState, useEffect, event listeners, o acceso al DOM. Los formularios del admin pueden ser Server Actions.
2. **Siempre `next/image`** para imágenes. Nunca `<img>`. Siempre definir `width`, `height` o `fill` + `sizes`.
3. **El cotizador persiste en localStorage.** Al montar `CotizadorWizard`, leer `localStorage.getItem('cotizador_draft')`; al cambiar de paso, guardar el estado parcial. Limpiar en submit exitoso.
4. **Validación con Zod en todas las API routes.** Nunca confiar en datos del cliente sin validar. Si falla Zod → retornar 400 con detalles.
5. **No commitear `.env.local`** — está en `.gitignore`. Usar `.env.example` como plantilla con nombres pero sin valores.
6. **Mobile-first siempre.** Escribir estilos base para móvil, agregar breakpoints `md:` y `lg:` para desktop. El cotizador especialmente debe ser perfecto en móvil.
7. **El PDF se genera en servidor.** La API route `/api/pdf/[id]` usa `renderToStream()` de @react-pdf/renderer. Nunca intentar renderizar PDFs en el cliente.
8. **RLS activado en Supabase.** No desactivar Row Level Security. Las políticas están definidas: anónimos solo INSERT en cotizaciones, admins autenticados tienen full access, portafolio tiene SELECT público.
```

---

## 16. Reglas No Negociables del Blueprint

1. **TypeScript strict mode activado.** Cero `any` implícitos. Tipos generados desde Supabase para todas las queries.
2. **Todas las API routes validan con Zod** antes de tocar la base de datos. Error 400 con detalles en caso de validación fallida.
3. **El middleware protege /admin/\* sin excepción.** Solo `/admin/login` es pública. Nunca bypassear la verificación de sesión.
4. **Un componente por archivo. Máximo 300 líneas.** Si un componente crece, extraer sub-componentes.
5. **Mobile-first siempre.** El cotizador, la galería y las páginas de servicio se prueban en móvil antes de considerar el paso terminado.
6. **Nunca `<img>` directamente.** Solo `next/image` para garantizar optimización y Core Web Vitals.
7. **Los emails de Resend deben funcionar** — verificar SPF/DKIM/DMARC en el dominio antes de launch. Sin esto, los leads llegan a spam.
8. **El portafolio usa fotos de referencia** en V1 (Unsplash o similares). Dejar el sistema listo para reemplazarlas fácilmente vía admin.
9. **Nunca commitear claves.** `.env.local` en `.gitignore`. `SUPABASE_SERVICE_ROLE_KEY` solo en variables de entorno de Vercel, nunca en código.
10. **El cotizador debe guardar progreso en localStorage.** Un usuario que recarga a la mitad no pierde sus respuestas.
