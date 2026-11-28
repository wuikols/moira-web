# Quitar WhatsApp de Meta Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminar la integración con WhatsApp Cloud API; el CRM solo recibe mensajes del sitio web.

**Architecture:** Primero se desconecta la interfaz del CRM, luego se borra el backend y sus dependencias. La base de datos no se toca.

**Tech Stack:** Next.js 16, TypeScript, Supabase, pnpm.

**Spec:** `docs/superpowers/specs/2026-11-28-quitar-whatsapp-meta-design.md`

## Global Constraints
- Sin migraciones ni borrado de tablas, filas o columnas.
- Se conservan: enlaces `wa.me`, `WhatsAppIcon`, `telefonoWhatsappCL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `usuarios_crm.telefono_whatsapp`, textos del sitio público, Mensajes web y correos de solicitud nueva.
- En `src/config/actividad-tipos.ts` se conservan `mensaje_whatsapp` y `whatsapp_bot_escalado` (actividades históricas).
- El proyecto no tiene framework de tests y no se agrega: la verificación es `tsc`, `lint`, `build` y búsquedas.

## Review Focus
- Un rol con permisos `whatsapp` guardados en la DB: Roles debe cargar y guardar sin error 400.
- Un usuario con `whatsapp_sin_leer` en su layout guardado: el Dashboard carga e ignora el widget.
- Actividades antiguas de WhatsApp: se ven en el historial sin enlaces a rutas borradas.
- Enlaces guardados a `/admin/whatsapp` o `/admin/mensajeria/whatsapp/...`: 404, sin error de servidor.
- Un rol que solo tenía permiso `whatsapp` (sin `leads`): no ve el menú Mensajería.

---

### Task 1: Línea base

- [ ] `pnpm install --frozen-lockfile`
- [ ] `pnpm exec tsc --noEmit`, `pnpm lint` y `pnpm build`; anotar los errores previos. El build necesita variables de entorno: si faltan, avisar y no inventarlas.

### Task 2: Quitar WhatsApp de la interfaz del CRM

**Files:**
- Delete: `src/app/admin/(protected)/{whatsapp,mensajeria/whatsapp,configuracion/whatsapp}/`, `src/components/admin/Whatsapp*.tsx`, `src/components/admin/dashboard/widgets/WidgetWhatsappSinLeer.tsx`
- Modify: `src/config/{mensajeria-tabs,configuracion-tabs,dashboard-widgets,recursos-crm}.ts`, `widgets/index.ts`, `AdminSidebar.tsx`, `AdminShell.tsx`, `AdminBreadcrumbs.tsx`, `AdminRealtimeNotifier.tsx`, `BusquedaGlobal.tsx`, `ConfiguracionSitioManager.tsx`, `app/admin/(protected)/layout.tsx`, `mensajeria/mensajes-web/page.tsx`, `api/admin/buscar/route.ts`, `api/admin/configuracion/route.ts`

**Interfaces / decisiones:**
- `MensajeriaClave = "mensajes-web" | "messenger" | "instagram"`.
- Badge `mensajeria` = solo `mensajesNuevos`; el menú Mensajería requiere solo `leads`.
- Se quita `whatsapp` de los permisos de `AdminShell`/`AdminSidebar`, del tipo de resultado de búsqueda y de las pestañas de configuración.
- El notificador en tiempo real deja de suscribirse a `whatsapp_mensajes`.
- Se quita la sección "Notificaciones de WhatsApp" y `whatsapp_numeros_notificacion` del PATCH de configuración.
- `recursos-crm.ts`: quitar `whatsapp` de la matriz. Antes, revisar `PermisosMatrix.tsx` y `api/admin/roles/[id]/permisos/route.ts`: si el guardado reenvía permisos almacenados, filtrar los recursos desconocidos en `PermisosMatrix` (el `z.enum` rechazaría la petición completa).

- [ ] Aplicar los cambios.
- [ ] `pnpm exec tsc --noEmit` sin errores nuevos.
- [ ] Commit: `feat(crm): quita WhatsApp de la interfaz del panel`

### Task 3: Quitar backend, bot y dependencias

**Files:**
- Delete: `src/lib/whatsapp/`, `src/app/api/{admin/whatsapp,webhooks/whatsapp,cron/recordatorio-whatsapp}/`, `src/config/{agente-faqs,agente-escalamiento}.ts`
- Modify: `src/app/api/cotizaciones/route.ts` (quitar import y bloque `notificarLeadNuevoPorWhatsapp`), `vercel.json` (quitar `crons`), `next.config.ts` (quitar `serverExternalPackages` y su comentario), `package.json`, `.env.example` (quitar `WHATSAPP_*`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`), `src/types/index.ts` (quitar tipos `Whatsapp*`, el campo `whatsapp_numeros_notificacion` y los miembros `"whatsapp"` sin uso), `CLAUDE.md` (tabla de variables)

- [ ] Confirmar con una búsqueda que nada fuera de lo borrado usa `openai`, `fluent-ffmpeg`, `@ffmpeg-installer/ffmpeg`, `emoji-picker-react`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`; luego `pnpm remove` de los paquetes sin uso (incluye `@types/fluent-ffmpeg`).
- [ ] Aplicar los cambios.
- [ ] `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`: sin errores nuevos respecto a Task 1.
- [ ] Buscar `lib/whatsapp|whatsapp_conversaciones|whatsapp_mensajes|api/admin/whatsapp|graph\.facebook` en `src`: cero resultados.
- [ ] Revisar los cinco puntos de Review Focus.
- [ ] Commit: `feat: elimina la integración con WhatsApp Cloud API`

### Después del despliegue (lo hace el usuario)
Seguir la sección "Meta" del diseño, en ese orden.
