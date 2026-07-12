# Plan de arquitectura: Etapa D9 — Rediseño SaaS Premium del panel

> Documento de planificación técnica. NO implementado todavía. Las 10 decisiones de producto ya
> están cerradas con el cliente (ver `CRM-PROGRESO.md`, sección "Etapa D9") — este documento
> responde el CÓMO técnico, no el QUÉ. Generado por revisión directa de `AdminShell.tsx`,
> `AdminSidebar.tsx`, `AdminHeader.tsx`, `layout.tsx` del panel, el Dashboard actual, el detalle de
> Solicitud, la ruta `PATCH /api/cotizaciones/[id]`, `ActividadTimeline.tsx`, `EditarCotizacionDialog.tsx`,
> `CotizacionActions.tsx`, el patrón de bucket privado de Proveedores, y `src/types/index.ts`.

## 0. Marco y restricciones (recordatorio, no se reabre)

- **Solo frontend.** Ninguna tabla nueva, ningún cambio de esquema salvo el bucket de Storage para
  fotos de perfil (aprobado explícitamente, decisión #9). Se permiten queries nuevas de **solo
  lectura** sobre tablas existentes, y escritura reusando columnas JSON ya existentes.
- **Una excepción de escritura nueva, ya aprobada:** el propio usuario editando su fila en
  `usuarios_crm` (Mi Perfil) — hoy ese PATCH es admin-only (`src/app/api/admin/usuarios/[id]/route.ts`).
- Fuera de alcance en este plan: ticketera, tareas asignables, exportar a Excel (diferidos), y
  seguimiento de pago real (pausado desde antes de D9).
- `AdminShell.tsx` / `AdminSidebar.tsx` / `AdminHeader.tsx` son **compartidos por absolutamente
  todas las pantallas del panel** — cualquier cambio ahí es el punto de mayor riesgo de esta etapa
  (ver sección 6).

---

## 1. Mapa de las 10 decisiones → archivos a crear/modificar

| # | Decisión | Impacto arquitectónico | Archivos |
|---|----------|------------------------|----------|
| 1 | Paleta compartida | **Ninguno.** Ya usa los tokens de `globals.css` / `configuracion_sitio`. Nada que tocar a nivel de datos; el rediseño visual debe seguir consumiendo `var(--primary)`/`--secondary`/`--accent` y nunca hardcodear un hex. | — (solo disciplina visual, sin archivo nuevo) |
| 2 | Sidebar respeta tema claro/oscuro | **Ninguno.** Ya funciona (`ThemeToggle` existente). Verificar que ningún estilo nuevo del rediseño fije `bg-black`/`bg-zinc-950` fijo como hace la referencia Nexus. | `src/components/admin/AdminSidebar.tsx` (solo clases, no lógica) |
| 3 | Chrome header/sidebar — anchos, logo en la intersección, secciones agrupadas | **Alto.** Requiere reestructurar `AdminShell.tsx` de flex a grid 2×2 (ver sección 2.1) y mover el bloque de logo fuera de `AdminSidebar.tsx`. | Modificar: `AdminShell.tsx`, `AdminSidebar.tsx`, `AdminHeader.tsx` (ajuste de alto para que calce con la fila superior del grid) |
| 4 | Búsqueda global visible + avatar/rol + tema | **Ninguno funcional.** Ya existe (`BusquedaGlobal.tsx` como trigger siempre visible en el header, dropdown de usuario ya con avatar/nombre/rol). Solo restyle visual del botón trigger (hoy es un botón compacto "Buscar... Ctrl K"). | Modificar (solo clases): `src/components/admin/BusquedaGlobal.tsx`, `AdminHeader.tsx` |
| 5 | Campanita de notificaciones con historial | **Alto — nuevo.** Ver sección 4. | Crear: `NotificacionesCampana.tsx`, `src/lib/crm/notificaciones.ts`, `src/app/api/admin/actividades/recientes/route.ts`. Modificar: `AdminHeader.tsx`, `layout.tsx`, `src/components/admin/ActividadTimeline.tsx` (extraer mapa de tipos compartido) |
| 6 | Dashboard nuevo (saludo, 4 KPI, 2 gráficos, listas rediseñadas) | **Alto — nuevo.** Ver sección 3. | Crear: `SaludoDashboard.tsx`, `GraficoIngresosPorMes.tsx`, `GraficoSolicitudesPorTipo.tsx`, `src/components/ui/chart.tsx` (shadcn), `src/config/frases-motivacionales.ts`. Modificar: `src/app/admin/(protected)/page.tsx` (reescritura casi completa). Nueva dependencia npm: `recharts`. |
| 7 | Detalle de Solicitud — ancho | **Bajo, pero con efecto en cascada.** `max-w-4xl` → `max-w-7xl` en una línea, pero el grid interno (`grid md:grid-cols-3 gap-6`) necesita rediseño de proporciones para no dejar espacio vacío — es literalmente el bug que se corrige. | Modificar: `src/app/admin/(protected)/cotizaciones/[id]/page.tsx` (línea 138 y el grid de layout que la envuelve) |
| 8 | Historial de Gestión con antes→después | **Medio — nuevo.** Ver sección 6 (detalle) más abajo en este documento (numerada como sección 5 del plan). | Modificar: `src/app/api/cotizaciones/[id]/route.ts` (PATCH), `ActividadTimeline.tsx`. Crear: `src/config/campos-solicitud.ts` (mapa de labels compartido) |
| 9 | Módulo Configuración consolidado + Mi Perfil | **Alto — nuevo.** Ver sección 5. | Ver inventario completo en sección 5.3 |
| 10 | Restyle Cotizaciones y Agenda | **Bajo.** Solo visual sobre datos que ya existen — sin queries ni endpoints nuevos. | Modificar (solo visual): `src/app/admin/(protected)/cotizaciones/page.tsx`, `src/app/admin/(protected)/agenda/page.tsx`, y sus subcomponentes de tabla/kanban/calendario ya existentes. El agente de diseño puede extraer subcomponentes (tarjeta KPI, tab con contador) libremente — no toca la capa de datos. |

---

## 2. Chrome compartido: AdminShell / AdminSidebar / AdminHeader

### 2.1 Restructurar `AdminShell.tsx` de flex a grid (decisión #3)

Hoy `AdminShell.tsx` es un flex-row: `[sidebar completo (logo+nav)] [flex-col: [header][main]]`. Para
que el logo quede "encajado en la intersección header+sidebar" (como pide la referencia Pompeyo), la
sidebar y el header dejan de ser dos bloques independientes y pasan a ser 4 celdas de un mismo grid
de escritorio:

```
┌─────────────┬──────────────────────────────┐
│   LOGO       │           HEADER              │  ← fila 1, alto = h-16 (o el nuevo alto premium)
├─────────────┼──────────────────────────────┤
│              │                                │
│   SIDEBAR    │            MAIN                │  ← fila 2, resto de la altura
│   (nav)      │                                │
└─────────────┴──────────────────────────────┘
```

Implementación recomendada (solo en `md:` hacia arriba — en móvil el sidebar sigue siendo el `Sheet`
deslizable actual, sin cambios):

```tsx
<div className="hidden md:grid h-[100dvh] grid-cols-[var(--sidebar-w)_1fr] grid-rows-[64px_1fr] bg-muted">
  <div className="border-r border-b border-border">{/* celda logo */}</div>
  <div className="border-b border-border">{/* AdminHeader, sin su propio border-b duplicado */}</div>
  <div className="border-r border-border overflow-y-auto">{/* AdminSidebar, solo nav+footer */}</div>
  <main className="overflow-auto p-6 md:p-8">{children}</main>
</div>
```

- `--sidebar-w` se deriva del mismo estado `collapsed` que ya vive en `AdminShell.tsx` (68px
  colapsado / 224px expandido — mismos valores que hoy usa `AdminSidebar.tsx`), así la celda del
  logo y la celda de la sidebar **siempre miden lo mismo de ancho** sin duplicar la lógica de
  colapsar.
- El bloque de logo (líneas 122–152 de `AdminSidebar.tsx` hoy) se mueve a un componente nuevo y
  pequeño, ej. `AdminLogoCell.tsx`, que recibe `collapsed`/`onToggleCollapse` — o se deja inline
  dentro de `AdminShell.tsx` si el equipo de diseño prefiere no crear un archivo de 30 líneas.
- `AdminSidebar.tsx` pierde el bloque de logo (líneas 122–152) — pasa a ser solo `<nav>` + footer
  (Ver sitio / Cerrar sesión), lo que además simplifica el componente.
- Mantener **exactamente** el mismo mecanismo de colapsar (`localStorage` key
  `admin_sidebar_collapsed`, ya en `AdminShell.tsx`) — no tocarlo.
- El layout móvil (`Sheet` + header con botón hamburguesa) no cambia de mecanismo, solo de estilos.

### 2.2 Sidebar reagrupada por secciones (decisión #3)

`NAV_PRINCIPAL` en `AdminSidebar.tsx` gana un campo `seccion` y el `.map()` se agrupa antes de
renderizar:

```ts
const NAV_PRINCIPAL: { ...; seccion: "Ventas" | "Operación" | "Recursos" }[] = [
  { href: "/admin", label: "Dashboard", ..., seccion: null }, // sin agrupar, siempre arriba
  { href: "/admin/cotizaciones", ..., seccion: "Ventas" },
  { href: "/admin/clientes", ..., seccion: "Ventas" },
  { href: "/admin/mensajes", ..., seccion: "Ventas" },
  { href: "/admin/whatsapp", ..., seccion: "Ventas" },
  { href: "/admin/agenda", ..., seccion: "Operación" },
  { href: "/admin/proyectos", ..., seccion: "Operación" },
  { href: "/admin/bodega", ..., seccion: "Operación" },
  { href: "/admin/proveedores", ..., seccion: "Recursos" },
  { href: "/admin/personal", ..., seccion: "Recursos" },
];
```

Agrupación exacta (qué ítem va en qué sección, y el texto final de la etiqueta) queda a criterio del
agente de diseño (`redesign-existing-projects` / `ui-ux-pro-max`) — esto solo fija la forma de dato
(`seccion` como string, filtrado por permiso igual que hoy vía `permisos[item.recurso]`, agrupado con
un `reduce`/`groupBy` antes del render). El filtrado por permisos no cambia: sigue siendo
`item.recurso === null || permisos[item.recurso]`, ahora aplicado antes de agrupar.

### 2.3 "Configuración" como ítem único (decisión #9, ver detalle completo en sección 5)

Se retira el bloque colapsable `NAV_AJUSTES` (líneas 209–279 de `AdminSidebar.tsx` hoy, incluida la
variante `ajustesPlano` para modo colapsado) y se reemplaza por **un solo `Link`** igual a los demás
ítems de `NAV_PRINCIPAL`, visible solo si `esAdmin` (mismo gate que hoy), apuntando a
`/admin/configuracion/sitio` (la primera pestaña). Esto **reduce**, no aumenta, la complejidad de
`AdminSidebar.tsx`: desaparece el estado `ajustesAbierto` y las dos variantes de submenú
(desplegado / plano-colapsado).

---

## 3. Dashboard nuevo — las 2 queries nuevas (decisión #6)

Ambas queries viven en el mismo Server Component que ya existe hoy,
`src/app/admin/(protected)/page.tsx` (no en un Route Handler): el patrón ya establecido en todo el
panel es "Server Component lee, Client Component muta" (regla de `CLAUDE.md`), y estos 2 gráficos son
de solo lectura, sin interacción que justifique un round-trip a un endpoint aparte. Se agregan al
mismo `Promise.all` que ya trae `cotizaciones`, `visitasHoy`, etc.

### 3.1 "Ingresos por mes" (línea, contratos firmados)

- **Fuente exacta:** tabla `contratos`, columnas `monto_total` (numeric) y `firmado_en` (timestamp),
  filtrado por `estado = 'firmado'` — confirmado en `src/types/index.ts` (`Contrato.monto_total`,
  `Contrato.firmado_en`, `ContratoEstado = "generado" | "firmado"`).
- **Query:**
  ```ts
  supabase
    .from("contratos")
    .select("monto_total, firmado_en")
    .eq("estado", "firmado")
    .gte("firmado_en", haceDoceMeses.toISOString())
    .order("firmado_en");
  ```
- **Agregación:** en JS, dentro del Server Component (no vista ni RPC nuevos — se evita crear
  cualquier objeto de base de datos nuevo, aunque técnicamente no sea una "tabla"). Se reduce a un
  `Map<"YYYY-MM", number>` sumando `monto_total`, y se **rellenan con 0 los meses sin contratos
  firmados** para que la línea no tenga huecos. Ventana: últimos 12 meses rodantes — volumen de
  contratos de una productora de eventos es bajo (decenas/año), agregar en memoria es trivial en
  performance.
- **Formato de montos:** reusar `formatCLP()` de `src/lib/utils.ts` (ya usado en todo el panel) para
  los tooltips/ejes del gráfico.

### 3.2 "Solicitudes por tipo de evento" (dona)

- **Fuente exacta:** columna `tipo_evento` de `cotizaciones` (`EventoTipo = "boda" | "graduacion" |
  "cumpleanos" | "corporativo" | "otro"`, `src/types/index.ts` línea 1).
- **Sin query nueva.** El Dashboard actual ya hace `supabase.from("cotizaciones").select("*")` para
  las tarjetas KPI y "últimas solicitudes" — ese mismo array `cotizaciones` ya trae `tipo_evento` por
  fila. La agregación es un `reduce` en JS sobre datos que **ya están en memoria**, sin tocar la red
  de nuevo.
- **Nota de limpieza incidental (no obligatoria, pero de bajo costo ya que se reescribe el archivo):**
  el `select("*")` actual trae todas las columnas de todas las cotizaciones históricas — al reescribir
  el Dashboard conviene acotar a `select("id, nombre_cliente, nombre_pareja, tipo_evento, estado,
  created_at")`, que es todo lo que el Dashboard nuevo necesita. Si se prefiere no tocar esa query por
  disciplina de cambio mínimo, no es bloqueante — queda como sugerencia.

### 3.3 Las otras 2 fuentes de datos del Dashboard (para que el build order tenga todo agrupado)

- **Clientes registrados:** `supabase.from("clientes").select("id", { count: "exact", head: true })`.
- **Proyectos en producción:** `supabase.from("proyectos").select("id", { count: "exact", head:
  true }).eq("estado", "en_curso")`.
- **Eventos próximos 7 días:** `supabase.from("proyectos").select("id", { count: "exact", head: true
  }).gte("fecha_evento", hoy).lte("fecha_evento", hoyMas7).neq("estado", "cancelado")` — se cuentan
  solo proyectos confirmados (post-firma de contrato), no cotizaciones tentativas, para que el número
  no incluya leads que aún podrían no concretarse. **Punto abierto a confirmar visualmente con el
  cliente durante el build** (no bloqueante): si prefiere incluir también cotizaciones con fecha
  activa pero sin contrato aún (mismo criterio "confirmado + tentativo" que ya usa la Agenda D3), es
  un cambio de una línea en el filtro, no de arquitectura.

### 3.4 Librería de gráficos

No hay ninguna instalada hoy (`recharts`, `d3`, `visx` — ninguna en `package.json`). Se recomienda
**`recharts`** vía el wrapper `chart.tsx` de shadcn/ui (`npx shadcn add chart`), porque:
1. Ya se usa shadcn/ui en todo el panel — el wrapper de shadcn expone los colores del gráfico como
   variables CSS (`--chart-1`, `--chart-2`, ...), que se pueden mapear directamente a los tokens
   `--primary`/`--secondary`/`--accent` ya existentes en `globals.css` — respeta la decisión #1
   (paleta compartida y configurable) sin hardcodear colores.
2. Es la integración estándar del skill `dataviz` ya previsto para esta construcción.

Componentes nuevos: `src/components/ui/chart.tsx` (generado por shadcn, no se edita a mano),
`src/components/admin/dashboard/GraficoIngresosPorMes.tsx` (Client Component, recibe los datos ya
agregados como prop — la agregación queda en el servidor, el componente solo dibuja) y
`GraficoSolicitudesPorTipo.tsx` (ídem).

---

## 4. Campanita de notificaciones (decisión #5)

### 4.1 Qué eventos se listan

Fuente: tabla `actividades` (sin tabla nueva). No todos los `tipo` que ya registra `actividades` son
igual de relevantes para una campanita — se define un allowlist **`TIPOS_NOTIFICABLES`**, reusando el
mismo mapa de tipos que ya vive en `ActividadTimeline.tsx` (líneas 23-44), menos:
- `mensaje_whatsapp` — ya tiene su propio badge en el sidebar (WhatsApp), incluirlo en la campanita
  sería ruido duplicado y de alto volumen.
- `propuesta_vista` — informativo pero no accionable, se deja fuera para no inflar el contador.

**Acción de refactor recomendada:** el mapa `TIPOS` de `ActividadTimeline.tsx` (label + ícono + color
por tipo) se extrae a `src/config/actividad-tipos.ts` y ambos componentes (`ActividadTimeline` y la
campanita nueva) lo importan — evita mantener 19 entradas duplicadas en dos archivos.

**Nota de cobertura (dejar anotada, no bloqueante):** los toasts en vivo de
`AdminRealtimeNotifier.tsx` hoy incluyen "RFQ respondida" y "Orden de compra confirmada/cancelada",
pero esos dos eventos **no** están en el mapa de tipos de `actividades` (no se loguean como fila en
esa tabla, solo se anuncian vía Realtime al momento). Como la campanita solo lee `actividades`
(mandato de la decisión #5, "sin tabla nueva"), esos 2 tipos de evento **no aparecerán en el
historial** de la campanita, solo en el toast momentáneo, igual que hoy. Cerrar esa brecha
requeriría agregar un `insert` a `actividades` en las rutas de RFQ/Orden de Compra — es un cambio
chico y de bajo riesgo, pero está fuera del alcance que se definió para esta etapa; queda anotado
para una iteración futura si el cliente lo pide.

### 4.2 De dónde vienen los datos y cómo se mantienen frescos

1. **Carga inicial:** se agrega una query más al `Promise.all` que ya existe en
   `src/app/admin/(protected)/layout.tsx` (mismo lugar que hoy calcula `badges`), gateada por el
   mismo flag `puedeVerLeads` que ya se calcula ahí (casi todos los tipos notificables cuelgan del
   ciclo de vida de una Solicitud/Cotización/Contrato/Ficha Técnica). Si el usuario no tiene permiso
   de `leads`, la campanita ni siquiera se monta — mismo criterio que ya usa `AdminShell` para montar
   o no `AdminRealtimeNotifier`.
   ```ts
   const { data: actividadesRecientes } = puedeVerLeads
     ? await supabase
         .from("actividades")
         .select("id, tipo, entidad_tipo, entidad_id, datos, created_at")
         .in("tipo", TIPOS_NOTIFICABLES)
         .order("created_at", { ascending: false })
         .limit(20)
     : { data: [] };
   ```
   Se pasa como prop nueva `notificacionesIniciales` a través de `AdminShell` → `AdminHeader` →
   `NotificacionesCampana` — exactamente la misma plomería que ya existe para `badges`.
2. **Actualización en vivo: no requiere código nuevo de Realtime.** `actividades` ya está en
   `TABLAS_TIEMPO_REAL` (`layout.tsx` línea 11) — `RealtimeRefresher` ya llama `router.refresh()`
   cuando se inserta una fila nueva ahí, lo que re-ejecuta `layout.tsx` (Server Component) y vuelve a
   pasar `notificacionesIniciales` actualizado hacia abajo. Es el mismo mecanismo que ya mantiene
   frescos los contadores del sidebar — se reusa tal cual, cero suscripciones nuevas.
3. **"Cargar más" (paginación más allá de las primeras 20):** único caso que sí necesita una ruta
   nueva, porque pasar de 20 a "cargar 20 más" es una interacción del usuario, no algo que deba vivir
   en el Server Component de layout. Nueva ruta de solo lectura:
   `GET /api/admin/actividades/recientes?before=<created_at_cursor>&limit=20` — usa el cliente
   `createClient()` de sesión (no el admin/service-role), así que RLS aplica igual que en la carga
   inicial; solo exige sesión autenticada (no un permiso especial nuevo, mismo dato que ya se podía
   leer paginado a mano). Se llama desde `NotificacionesCampana.tsx` al hacer scroll o clic en
   "Cargar más" dentro del dropdown — no se construye una pantalla nueva de "todas las
   notificaciones".

### 4.3 Resolver de navegación (el punto más delicado de este componente)

Al hacer clic en una notificación hay que llevar al usuario al registro correcto. El problema: para
tipos como `propuesta_aprobada`, `contrato_firmado` o `ficha_tecnica_creada`, la columna
`entidad_id` de `actividades` apunta al **id de la propuesta/contrato/ficha técnica**, no al id de la
Solicitud (`cotizacion_id`) que es lo que arma la URL real (`/admin/cotizaciones/[id]`) — se puede
confirmar mirando `src/app/api/cotizaciones/[id]/route.ts`, que sí usa `entidad_tipo: "lead",
entidad_id: id` (ahí `entidad_id` sí es directamente la cotización), pero las rutas que insertan
`propuesta_enviada`/`contrato_generado`/`ficha_tecnica_creada` no se revisaron en este plan y deben
confirmarse antes de construir esto — **grepear los `insert` a `actividades` en `src/app/api/admin/
propuestas`, `.../contratos`, `.../fichas-tecnicas`, `.../rfqs`, `.../ordenes-compra` es el primer
paso técnico de esta parte, no asumir el nombre exacto de `entidad_tipo` sin verificarlo.**

Se centraliza esa traducción en un helper nuevo, **`src/lib/crm/notificaciones.ts`**, con una función
`resolverHrefActividad(entidad_tipo, entidad_id)` que:
- `lead` / `cliente` → link directo (`entidad_id` ya es el id correcto).
- `propuesta` / `contrato` / `ficha_tecnica` → una query adicional, con `.in()` sobre el lote de ids
  del batch (no una query por fila), a la tabla correspondiente para traer su `cotizacion_id`, y arma
  `/admin/cotizaciones/${cotizacion_id}`.
- `rfq` / `orden_compra` → mismo patrón resolviendo hacia `proyecto_id` → `/admin/proyectos/${id}`.

Este helper se usa **tanto** en la carga inicial (`layout.tsx`) como en la ruta de "cargar más" — una
sola implementación, no duplicada.

### 4.4 Mecanismo de "visto" — 100% en `localStorage`, sin campo nuevo en base de datos

- Clave: `admin_notif_vistas_hasta` (string ISO 8601).
- Al montar `NotificacionesCampana.tsx` por primera vez en un navegador (clave ausente), se
  inicializa inmediatamente al timestamp actual — evita que un usuario nuevo vea un backlog completo
  marcado como "no leído" apenas entra.
- Badge (número/punto rojo sobre la campana) = cantidad de items del batch cargado con
  `created_at > vistas_hasta`.
- Al **abrir** el dropdown (`onOpenChange(true)`), se actualiza `localStorage` al timestamp actual y
  el badge se limpia de inmediato — modelo "todo visto al abrir", igual que WhatsApp Web (mismo
  criterio visual que ya usan los globos del sidebar, aunque esos sí usan un campo de BD). No se
  guarda un array creciente de ids vistos — eso violaría el mandato explícito de la decisión #5 de no
  tocar el esquema, además de crecer sin límite en `localStorage`.
- Si llegan notificaciones nuevas mientras el dropdown está abierto, se muestran en la lista pero no
  se cuentan como "no leídas" hasta que se cierre y reabra — simplificación aceptable dado que el
  dropdown ya está siendo mirado en ese momento.

---

## 5. Módulo Configuración + Mi Perfil (decisión #9)

### 5.1 Consolidar `NAV_AJUSTES` en un solo ítem con pestañas internas

**Decisión de bajo riesgo elegida a propósito:** no se mueven de URL las pantallas existentes
(`/admin/configuracion/sitio`, `/admin/configuracion/usuarios`, `/admin/configuracion/roles`,
`/admin/portafolio`, `/admin/slider`). Moverlas bajo un único prefijo `/admin/configuracion/*`
obligaría a redirecciones y a revisar cualquier link ya guardado (búsqueda global, badges,
bookmarks internos del equipo) — riesgo innecesario para una etapa "solo frontend". En su lugar se
construye una **barra de pestañas compartida**, un solo componente reusado visualmente en las 6
páginas (5 existentes + Mi Perfil), sin tocar el ruteo:

```
src/components/admin/ConfiguracionTabs.tsx   ← nuevo, Client Component (usa usePathname)
src/config/configuracion-tabs.ts             ← nuevo, la lista de 6 pestañas (href + label + icon)
```

Cada una de las 6 páginas monta `<ConfiguracionTabs activa="sitio|usuarios|roles|portafolio|slider|perfil" />`
en su encabezado. El componente resuelve el resaltado de la pestaña activa por prop explícita (no por
`pathname.startsWith`, porque `/admin/portafolio` y `/admin/slider` no comparten prefijo con las
demás) — más simple y a prueba de errores que inferirlo.

### 5.2 Pestaña nueva "Mi Perfil"

Página nueva: `src/app/admin/(protected)/configuracion/perfil/page.tsx` (Server Component — trae la
fila propia de `usuarios_crm` vía el cliente de sesión, RLS ya la deja leer su propia fila hoy).

Componentes cliente nuevos:
- **`PerfilForm.tsx`** — nombre y teléfono. Llama al endpoint nuevo (sección 5.3).
- **`PerfilCambiarPassword.tsx`** — dos campos (nueva contraseña + confirmar), llama directo a
  `supabase.auth.updateUser({ password })` desde el cliente. **Cero backend nuevo** para esta parte
  (tal como especifica la decisión #9) — el SDK de Supabase Auth ya maneja la sesión activa.
- **`PerfilFoto.tsx`** — input de archivo + preview, sube al bucket nuevo (sección 5.4).

### 5.3 Endpoint de escritura nuevo — la única excepción de escritura aprobada

`src/app/api/admin/perfil/route.ts`, método `PATCH`. Se modela sobre
`src/app/api/admin/usuarios/[id]/route.ts` (ya existe, hoy es admin-only vía
`requirePermission("usuarios", "edit")`) pero con diferencias deliberadas de seguridad:

- **No** usa `requirePermission("usuarios", "edit")` — cualquier usuario autenticado puede llamar
  esta ruta, porque solo edita **su propia fila**.
- El `id` de la fila a actualizar **nunca** viene del body — se toma exclusivamente de
  `supabase.auth.getUser()` en el servidor (`.eq("id", user.id)`), igual que ya hace
  `requirePermission()` internamente. Esto es lo que hace la ruta segura pese a no exigir el permiso
  `usuarios:edit`: un usuario jamás puede pasar el `id` de otra persona.
- Allowlist `.strict()` deliberadamente angosta — **solo** los 3 campos que decisión #9 autoriza a
  autoeditar:
  ```ts
  const patchSchema = z.object({
    nombre_completo: z.string().trim().min(1).optional(),
    celular: z.string().trim().nullable().optional().refine(...),
    avatar_url: z.string().url().nullable().optional(),
  }).strict();
  ```
  Explícitamente **excluidos** (aunque la tabla los tenga): `rol_id`, `activo`,
  `debe_cambiar_password`, `email`, `rut`, `username` — evita que este endpoint se convierta en una
  vía de escalamiento de privilegios por error de copy-paste futuro.

Subida de foto en ruta separada (mismo patrón que Proveedores divide metadata de documento y subida
de archivo): `src/app/api/admin/perfil/foto/route.ts`, método `POST`, `multipart/form-data`, sube al
bucket nuevo y devuelve la URL pública para que `PerfilForm`/`PerfilFoto` la persista con un segundo
llamado al PATCH de arriba (o se combina en una sola llamada — decisión de implementación menor).

### 5.4 Bucket de Storage nuevo: **público**, no privado — con justificación

El patrón ya usado en el proyecto (`proveedor-documentos`, `personal-documentos`) es bucket privado +
URL firmada de 60s, porque esos documentos son sensibles (RUT, certificados de antecedentes). Para
fotos de perfil se recomienda lo opuesto — **bucket público de baja resolución**, bucket nuevo
`perfil-fotos`:

1. **No es información sensible.** Es la foto de un miembro del equipo, visible para cualquier otro
   miembro del equipo de todas formas (aparece en "Asignado a", en el dropdown de usuario). No es un
   documento con valor legal ni un dato personal protegido en el mismo sentido que un certificado de
   antecedentes.
2. **El patrón actual del código YA asume URLs públicas para avatares.** `avatar_url` en
   `usuarios_crm` hoy se llena con la URL de foto de perfil de Google (login OAuth), que ya es una URL
   pública servida directo en `<Image src={avatarUrl}>` en `AdminHeader.tsx` (línea 66-73) — sin
   ningún mecanismo de refresco de URL firmada. Usar un bucket privado obligaría a construir ese
   mecanismo de refresco (la URL firmada expira a los 60s pero el avatar se renderiza en **cada**
   página del panel, todo el día) — una complejidad real para un beneficio de privacidad marginal.
3. **Mitigación de "baja resolución":** se recomienda comprimir/recortar la imagen a máx. 512×512px
   **en el cliente** (via `<canvas>`, antes de subir) — no es un requisito de seguridad, es solo para
   no acumular archivos pesados en Storage. El servidor igual valida un tope duro de tamaño (ej. 2MB)
   por si el recorte del cliente falla o se salta.

**Estructura de paths:** `{user_id}/avatar.{ext}` — determinístico, no versionado. Subir una foto
nueva sobrescribe la anterior en el mismo path, así que nunca quedan archivos huérfanos y no hace
falta un paso de borrado aparte.

**Políticas del bucket (Storage RLS):**
```sql
-- Lectura pública (bucket marcado "Public" en Supabase Storage)
-- Escritura: solo el propio usuario, en su propia carpeta
CREATE POLICY "perfil_fotos_insert_propio" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'perfil-fotos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "perfil_fotos_update_propio" ON storage.objects FOR UPDATE
  USING (bucket_id = 'perfil-fotos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "perfil_fotos_delete_propio" ON storage.objects FOR DELETE
  USING (bucket_id = 'perfil-fotos' AND (storage.foldername(name))[1] = auth.uid()::text);
```
El bucket en sí (no una tabla) se crea directo en Supabase (dashboard o MCP), igual que se hizo con
`proveedor-documentos`/`personal-documentos` — no es un cambio de esquema de base de datos relacional,
es configuración de Storage, coherente con lo aprobado en la decisión #9.

---

## 6. Detalle de Solicitud (decisiones #7 y #8)

### 6.1 Ancho del contenedor (decisión #7)

`src/app/admin/(protected)/cotizaciones/[id]/page.tsx` línea 138: `max-w-4xl` → `max-w-7xl`. Cambiar
solo esa clase sin más **no resuelve el problema real** (el cliente mostró captura de espacio
sobrante) — el `grid md:grid-cols-3 gap-6` inmediatamente después (línea 158) fue diseñado para un
contenedor angosto, y en `max-w-7xl` esa proporción 1/3 + 2/3 puede volver a dejar espacio vacío o
columnas desproporcionadas. El agente de diseño debe revisar esa proporción como parte del mismo
cambio (ej. `lg:grid-cols-4` con el bloque de "Gestión" ocupando 1 columna y el contenido en pestañas
ocupando 3, o el patrón que mejor calce con la referencia Pompeyo) — se anota acá para que no se
trate como una sola línea trivial.

### 6.2 Historial de Gestión con antes → después (decisión #8)

**En la API (`src/app/api/cotizaciones/[id]/route.ts`, PATCH, líneas ~104-113):** hoy guarda
`datos: { campos_modificados: camposModificados }` (solo nombres de campo). Cambia a:

```ts
if (camposModificados.length > 0) {
  const cambios = camposModificados.map((campo) => ({
    campo,
    anterior: actualRecord[campo],
    nuevo: nuevoRecord[campo],
  }));
  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: id,
    tipo: "lead_editado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cambios }, // reemplaza campos_modificados — mismo campo JSON ya existente, sin migración
  });
}
```

- **Caso especial `asignado_a`:** el valor crudo es un UUID, no un nombre — mostrar un UUID en el
  timeline no sirve. Se resuelve **en el momento de escribir** (no al leer): la ruta ya tiene acceso
  al cliente admin, así que antes de insertar hace una consulta liviana a `usuarios_crm` para los 2
  ids (`anterior`/`nuevo`, si difieren de null) y guarda además `anterior_label`/`nuevo_label` con el
  nombre. Se resuelve en escritura (no en lectura) a propósito: si ese usuario cambia de nombre
  después, el historial sigue reflejando el nombre que tenía en ese momento — coherente con cómo el
  resto del sistema trata evidencia histórica (ej. montos congelados en documentos ya firmados).
- **Caso especial `estado`:** mapear al label ya definido en `ESTADOS` dentro de
  `src/components/admin/CotizacionActions.tsx` — **reusar ese array**, no duplicarlo. Se recomienda
  moverlo a `src/config/campos-solicitud.ts` (junto con los labels del resto de los campos editables,
  ej. `tipo_evento`, `lugar_evento`, etc., que hoy solo existen implícitos en el JSX de
  `CotizacionCamposForm.tsx`) para que tanto `CotizacionActions.tsx` como la nueva vista de timeline
  importen la misma fuente de verdad.
- **Campos de texto libre largos** (`notas_internas`, `descripcion`): se guarda el valor completo en
  `datos.cambios` (son campos chicos, sin riesgo de blob gigante), pero el render del timeline trunca
  visualmente a ~120 caracteres con un "ver más" — decisión de UI, no de almacenamiento.

**En `ActividadTimeline.tsx`:** el render de `tipo === "lead_editado"` deja de mostrar solo el label
genérico "Solicitud editada" y agrega, debajo, una lista por cada entrada de `datos.cambios`:
`{labelCampo(c.campo)}: {formatValor(c.anterior)} → {formatValor(c.nuevo)}`, usando el mismo mapa de
labels de `src/config/campos-solicitud.ts` mencionado arriba. Actividades antiguas (guardadas antes
de este cambio, con la forma vieja `{ campos_modificados: [...] }`) deben seguir renderizando sin
romper — el componente revisa si `datos.cambios` existe; si no, cae al comportamiento genérico actual
("Solicitud editada", sin detalle). **No se migran registros históricos** — coherente con "no tocar
el esquema", y es información de auditoría vieja de bajo impacto no tenerla con el detalle nuevo.

---

## 7. Orden de construcción recomendado

El criterio de orden: **tocar primero lo que es aditivo y no rompe nada existente, dejar para el
final lo que reestructura el chrome compartido** (mayor probabilidad de reventar alguna pantalla si
algo sale mal, así que conviene tener ya probado el resto del sistema antes de tocarlo).

### Fase A — Aditivo puro, cero riesgo de romper pantallas existentes
1. Decisión #8 (historial antes→después): cambio acotado a un archivo de API + un componente de
   lectura. Se prueba solo, aislado, en una sola pantalla (`cotizaciones/[id]`).
2. Decisión #7 (ancho del contenedor): mismo archivo que el punto anterior, se prueba junto.
3. Decisión #6 (Dashboard): página independiente, no comparte componentes con el resto del panel
   salvo el layout (`AdminShell`, que en esta fase todavía no se toca). Instalar `recharts`/`chart.tsx`
   acá.

### Fase B — Configuración + Mi Perfil (nuevo, pero aislado en sus propias rutas)
4. Bucket `perfil-fotos` + políticas (Supabase, fuera del código).
5. Endpoint `PATCH /api/admin/perfil` + `POST /api/admin/perfil/foto`.
6. Pestaña "Mi Perfil" + `ConfiguracionTabs.tsx` montado en las 5 páginas existentes (sin mover
   ninguna URL) — se prueba que las 5 pantallas de Ajustes siguen funcionando exactamente igual, solo
   con la barra de pestañas nueva encima.

### Fase C — Campanita de notificaciones (nuevo, pero un widget acotado dentro de un header que
   todavía no se ha reestructurado)
7. `src/lib/crm/notificaciones.ts` (resolver de navegación) + ruta `GET /api/admin/actividades/recientes`.
8. Query nueva en `layout.tsx` + prop hacia `AdminHeader` → `NotificacionesCampana.tsx`. Se prueba en
   el header **actual** (sin el grid nuevo todavía) para aislar cualquier bug de la campanita de
   cualquier bug de la reestructuración del chrome.

### Fase D — Reestructuración del chrome compartido (el cambio de mayor riesgo, al final a propósito)
9. Extraer bloque de logo de `AdminSidebar.tsx`.
10. Reestructurar `AdminShell.tsx` a grid (sección 2.1). Probar en **las dos** variantes de sidebar
    (expandida/colapsada) y en **los dos** temas (claro/oscuro) antes de seguir — es el punto donde
    algo roto se nota en absolutamente todas las pantallas.
11. Reagrupar `NAV_PRINCIPAL` por secciones + consolidar `NAV_AJUSTES` → ítem único "Configuración"
    (secciones 2.2 y 2.3) — ligado a este paso porque toca el mismo archivo (`AdminSidebar.tsx`) que
    el punto 9-10.
12. Restyle del header (búsqueda ya visible, dropdown de usuario) — ajustes finos de estilo, bajo
    riesgo porque la lógica no cambia, solo clases.

### Fase E — Restyle visual sin cambios de arquitectura
13. Decisión #10 (Cotizaciones y Agenda) — al final porque no depende de nada de lo anterior y es
    puro trabajo visual sobre datos existentes; se puede incluso paralelizar con las fases B/C si el
    equipo de diseño tiene ancho de banda.

**Por qué este orden y no otro:** las fases A–C agregan superficie nueva sin tocar el árbol de
componentes que renderiza cada pantalla del panel (`AdminShell`) — si algo falla, el radio de daño es
una pantalla, no todas. La fase D es la única que toca ese árbol compartido, así que se hace con el
resto del sistema ya estable y probado, minimizando cuánto hay que volver a verificar si algo se
rompe ahí.

---

## 8. Riesgos concretos de tocar AdminShell / AdminSidebar / AdminHeader

Estos 3 archivos se renderizan en **cada una** de las ~20 rutas del panel (todo lo que cuelga de
`src/app/admin/(protected)/layout.tsx`). Un bug acá no se limita a una pantalla — se nota en todas
simultáneamente. Riesgos específicos de esta etapa:

1. **Ruptura del layout responsivo.** El paso de flex a CSS grid en `AdminShell.tsx` (sección 2.1)
   cambia el modelo de caja completo del panel de escritorio. Si el `grid-template-rows: 64px 1fr` no
   calza exactamente con el alto real de `AdminHeader.tsx` (que hoy es `h-16` = 64px, pero el rediseño
   "premium" podría querer un header más alto), la celda del logo queda desalineada visualmente contra
   el header — hay que fijar el alto en **una sola fuente de verdad** (una constante o variable CSS
   compartida entre `AdminShell.tsx` y `AdminHeader.tsx`), no dos números hardcodeados por separado
   que se puedan desincronizar en un cambio futuro.
2. **El modo colapsado de la sidebar se prueba mucho menos que el expandido.** Al mover el logo fuera
   de `AdminSidebar.tsx`, la variante `collapsed` (rail angosto de 68px, con el logo chico
   `Favicon.png` en vez de `Logo`) tiene que seguir funcionando igual, ahora coordinada entre 2
   componentes (`AdminShell` decide el ancho de la celda del logo, `AdminSidebar` decide el ancho de
   la celda de nav) en vez de uno solo — dos lugares que ahora deben coincidir en el mismo ancho.
   Probar explícitamente: colapsar → recargar página (el estado persiste en `localStorage`) → verificar
   que ambas celdas (logo y nav) se angostaron igual, en ambos temas.
3. **`AdminRealtimeNotifier` y `RealtimeRefresher` se montan en el árbol actual de `AdminShell`/
   `layout.tsx` — no deben duplicarse ni dejar de montarse** al reestructurar el JSX. Son invisibles
   (retornan `null`), así que un error de "se dejó de renderizar este componente" no se nota
   visualmente en un QA superficial — solo se nota cuando alguien reporta que dejaron de llegarle
   notificaciones en vivo. Checklist explícito de prueba: crear una cotización de prueba desde el
   sitio público y confirmar que el toast en vivo **y** la campanita nueva reaccionan, después de
   reestructurar el shell.
4. **La campanita nueva y el `BusquedaGlobal.tsx` existente compiten por espacio horizontal en el
   header**, junto con `ThemeToggle` y el dropdown de usuario — en pantallas angostas (`md:` límite
   inferior, antes de caer al menú hamburguesa) puede no entrar todo. Probar explícitamente en el
   ancho mínimo de escritorio soportado (768px, el breakpoint `md:` ya usado en todo el panel), no
   solo en 1440px+.
5. **Permisos por rol y el ítem "Configuración" único.** Hoy `esAdmin` gatea todo el bloque
   `NAV_AJUSTES`. Al colapsarlo a un solo ítem hay que preservar exactamente el mismo gate
   (`esAdmin`, no un permiso de `rol_permisos` — Configuración incluye Roles y Permisos, que ya tiene
   su propia razón documentada en D8a para exigir admin puro, no `has_permission()`). Un error acá
   podría exponer el ítem "Configuración" a roles no-admin, o al revés, ocultarlo también al
   Administrador.
6. **Botón "Cerrar sesión" y "Ver sitio" (footer de la sidebar) no deben perderse** en la
   reestructuración — quedan fáciles de olvidar porque no forman parte de ningún array de navegación
   iterado, están hardcodeados al final de `AdminSidebar.tsx` (líneas 283-307).
7. **Ancho del contenedor del Dashboard vs. el resto del panel.** El Dashboard (decisión #6) no tiene
   hoy un `max-w-*` propio — usa el `p-6 md:p-8` de `<main>` directamente. Los 2 gráficos nuevos deben
   comportarse bien en el mismo ancho fluido que ya usan las demás pantallas (no fijar un `max-w`
   nuevo que quede inconsistente con, por ejemplo, la tabla de Cotizaciones al lado en la navegación).
8. **Nueva dependencia npm (`recharts`, vía shadcn) debe pasar `pnpm build` sin el problema de memoria
   ya visto antes en este proyecto** (bitácora 2026-07-12: `pnpm build` falló una vez por falta de RAM
   disponible en la máquina, no por un bug de código). Verificar con memoria libre suficiente antes de
   asumir que un fallo de build es un bug real de esta etapa.

---

## 9. Resumen de cambios de dependencias

| Cambio | Detalle |
|--------|---------|
| Nueva dependencia npm | `recharts` (instalada indirectamente vía `npx shadcn add chart`) |
| Nuevo bucket de Storage | `perfil-fotos` — público, políticas de escritura restringidas a la propia carpeta del usuario (sección 5.4) |
| Sin cambios de esquema SQL | Ninguna tabla nueva, ninguna columna nueva. Todo lo demás reusa columnas/tablas existentes. |

---

## 10. Puntos abiertos a verificar antes/durante el build (no bloquean empezar, pero hay que confirmarlos)

1. **Valores exactos de `entidad_tipo`** que usan los `insert` a `actividades` en las rutas de
   propuestas/contratos/fichas-tecnicas/rfqs/ordenes-compra — necesarios para el resolver de
   navegación de la campanita (sección 4.3). Verificar con un grep antes de escribir
   `notificaciones.ts`, no asumir los nombres usados como ejemplo en este plan.
2. **Alto exacto del header "premium"** que se defina visualmente (sección 8, riesgo #1) — debe
   fijarse como una sola constante compartida antes de escribir el grid de `AdminShell.tsx`.
3. **Criterio de "Eventos próximos 7 días"** (sección 3.3): ¿solo proyectos confirmados, o también
   cotizaciones con fecha activa como hace la Agenda D3? Definido por defecto como "solo confirmados"
   en este plan; cambiarlo es una línea, no una decisión de arquitectura.
4. **Agrupación exacta de la sidebar por secciones** (sección 2.2) — la forma de dato ya está
   definida, el contenido final (qué va en cada grupo, cómo se llama cada grupo) queda para el agente
   de diseño visual.
