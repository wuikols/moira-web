# Plan técnico — Etapa D8b: Cotizaciones (editar completo, eliminar, crear manual)

**Estado:** Planificación (sin construir). Generado por el agente de arquitectura antes de tocar código, según lo pedía `CRM-PROGRESO.md`.
**Fecha:** 2026-07-10
**Alcance:** Las 3 capacidades que faltan sobre la tabla `cotizaciones` ("Solicitud" en la UI): edición completa desde el panel, eliminación con las reglas correctas, y creación manual por un vendedor.

Este documento asume que quien lo retome ya leyó `CLAUDE.md` y la sección D8 de `CRM-PROGRESO.md`. No repite las 9 decisiones ya cerradas con el cliente — las referencia por número.

---

## 0. Hallazgos de la investigación de código (importantes — cambian supuestos del encargo)

Antes de diseñar hubo que verificar contra el código real qué existe hoy. Tres hallazgos cambian el enfoque respecto a lo que se asumía al encargar esta tarea:

### 0.1 `consentimiento_aceptado` NO es una columna de `cotizaciones`

Se asumía que había que proteger un campo `consentimiento_aceptado` en la tabla `cotizaciones` para que nunca sea editable. Al revisar `src/app/api/cotizaciones/route.ts` (POST público) y `src/types/index.ts`, se confirma que:

- `consentimiento_aceptado` es un campo **solo del formulario público** (checkbox en `Step8Presupuesto.tsx`, validado como `z.literal(true)` en el Zod schema del POST público) que actúa como *gate* de envío.
- Se descarta explícitamente antes de insertar: `const { consentimiento_aceptado: _consentimiento, turnstile_token, ...data } = parsed.data;` — **nunca llega a la tabla `cotizaciones`**.
- La evidencia legal real vive en una tabla separada, **`consentimientos`** (`lead_id`, `cliente_id`, `tipo`, `texto_version`, `ip`, `user_agent`), poblada solo por el POST público, con inserción *best-effort* (si falla, no bloquea la respuesta pero queda logueado).
- La interfaz `Cotizacion` en `src/types/index.ts` no tiene ningún campo `consentimiento_aceptado`.

**Consecuencia para el diseño:** la protección "nunca editable" no se implementa excluyendo un campo inexistente del PATCH — se implementa con un **schema Zod de allowlist estricta** para la edición completa (ver §3.1) que solo permite escribir los campos del evento, y **ninguna ruta de D8b debe tocar la tabla `consentimientos`** (ni editarla ni, salvo el caso ya existente de eliminación por spam, borrarla). Esto es más simple de lo previsto: no hace falta ninguna migración para "bloquear" este campo, porque nunca existió como columna editable.

### 0.2 `origen` ya existe y ya se usa exactamente para esto

`Cotizacion.origen?: string` ya existe en el tipo, y el POST público ya escribe `origen: "web_cotizador"` al insertar. **No hace falta ninguna columna nueva** para distinguir "creada por el cliente vía web" de "creada manualmente por un vendedor" — D8b solo tiene que escribir `origen: "manual_admin"` en la creación manual y no tocar `origen` en las ediciones.

### 0.3 El DELETE ya existente (`src/app/api/cotizaciones/[id]/route.ts`) es un caso parcial y distinto al de la decisión #7

El DELETE ya construido (documentado en el CRM-PROGRESO como "eliminar solicitudes falsas o spam", pendiente de subir a producción) ya:
- Verifica permiso `requirePermission("leads", "delete")` (permiso ya sembrado en `rol_permisos` para Ventas, ver `migrations.sql` línea ~299 — comentario explícito: *"Deja preparado (sin efecto hasta que exista UI) el permiso de eliminar cotizaciones para Ventas, para cuando se construya D8b"*).
- Verifica que no haya `contratos` ni `proyectos` asociados (409 si los hay).
- Borra primero la fila de `consentimientos` (porque `consentimientos.lead_id` no tiene `ON DELETE CASCADE` hacia `cotizaciones`, así que si no se borra antes, el DELETE de `cotizaciones` falla por integridad referencial) y luego borra la cotización.
- Registra `actividades` con `tipo: "lead_eliminado"`.

Lo que **le falta** para cumplir la decisión #7 tal cual está escrita ("solo si sigue en estado 'nueva' **y no tiene propuesta**, contrato ni proyecto asociado"):
- No verifica `propuestas` asociadas (solo contratos y proyectos).
- No verifica que `estado === "nueva"`.

Y hay una **tensión real que no estaba resuelta** y que hay que decidir con el cliente antes de programar (ver §6.1): este DELETE **borra permanentemente la fila de `consentimientos`** — es decir, destruye la evidencia legal Ley 21.719 — para *cualquier* cotización elegible, incluidas las que llegaron por el formulario web real. La propia bitácora de `CRM-PROGRESO.md` anota: *"casi ninguna cotización que llegó por el cotizador web va a poder eliminarse de verdad... porque cada una tiene registrado el consentimiento legal del cliente y ese registro no se puede borrar"* — lo cual contradice lo que el código ya hace hoy. D8b no puede resolver esto silenciosamente; hay que confirmar el criterio (propuesta de resolución en §6.1).

---

## 1. Modelo de datos

**No se necesita ninguna migración SQL para D8b.** Todo lo que hace falta ya existe como columna:

| Necesidad | Columna que ya cubre esto |
|---|---|
| Marcar que una cotización fue creada manualmente (sin consentimiento web) | `cotizaciones.origen` (string libre, ya usado como `"web_cotizador"`) → usar `"manual_admin"` |
| Registrar quién y cuándo hizo cada acción | Tabla `actividades` (ya existe, mismo mecanismo que D8a) |
| Distinguir si existe evidencia de consentimiento web | Presencia/ausencia de una fila en `consentimientos` con `lead_id = cotizaciones.id` (no hace falta duplicar esto como columna en `cotizaciones` — se puede derivar con un `EXISTS`/`count` cuando se necesite, o simplemente inferirse de `origen`) |
| "Marcar como perdida" en vez de eliminar | Ya soportado: `estado` ya incluye el valor `"perdida"` en `CotizacionEstado`, y el PATCH ya permite cambiar `estado` |

**Única decisión de datos pendiente:** si se resuelve mantener el comportamiento actual de "eliminar de verdad borra igual el consentimiento" para el caso de spam confirmado (ver §6.1), no hace falta nada nuevo. Si en cambio se decide impedir el borrado de `consentimientos` para leads con `origen = "web_cotizador"`, tampoco hace falta migración — es una condición adicional en el DELETE (§3.2).

No se necesita agregar `RecursoCrm` ni `AccionCrm` nuevos (ver §2).

---

## 2. Diseño de permisos

`RecursoCrm` ya incluye `"leads"` (label "Solicitudes (leads)", grupo Ventas — ver `src/config/recursos-crm.ts`) y `AccionCrm` ya es genérico (`read | create | edit | delete`) para todos los recursos. **D8b no necesita ningún módulo ni acción nueva** — reutiliza exactamente la matriz que D8a ya construyó:

| Capacidad D8b | Permiso requerido | Estado del permiso hoy |
|---|---|---|
| Editar cotización completa | `requirePermission("leads", "edit")` | Acción ya existe en la matriz; falta que la ruta PATCH la exija (hoy no la exige, ver §3.1) |
| Eliminar / marcar perdida | `requirePermission("leads", "delete")` | Ya implementado en el DELETE existente; ya sembrado para Ventas en `rol_permisos` |
| Crear manualmente | `requirePermission("leads", "create")` | Acción ya existe en la matriz; no hay ninguna ruta que la use todavía para cotizaciones |

Esto confirma que la granularidad "Nivel A" (decisión #2) alcanza sin dividir "Cotizaciones" en sub-secciones: las 3 capacidades de D8b son simplemente las acciones `edit`/`delete`/`create` del mismo recurso `leads` que ya gobierna hoy ver/gestionar solicitudes. No hace falta tocar `src/config/recursos-crm.ts` ni la pantalla de Roles y Permisos de D8a.

**Nota de seguridad a corregir en el camino:** el PATCH actual (`src/app/api/cotizaciones/[id]/route.ts`) verifica que exista un usuario autenticado (`supabase.auth.getUser()`) pero **no llama a `requirePermission("leads", "edit")`** — se apoya únicamente en la política RLS de Supabase sobre `UPDATE` en `cotizaciones` (no está en `migrations.sql`, probablemente aplicada directamente en Supabase antes de que existiera este archivo incremental). Antes de extender el PATCH hay que:
1. Confirmar con el MCP de Supabase (`list_tables` / revisar policies) qué política RLS gobierna hoy `UPDATE` sobre `cotizaciones` y si ya exige `has_permission('leads','edit')`.
2. Agregar de todas formas `requirePermission("leads","edit")` explícito en la ruta (defensa en profundidad, mismo patrón que ya usa el DELETE) — no depender solo de RLS para una ruta que ahora va a aceptar muchos más campos.

---

## 3. Rutas API

### 3.1 PATCH `/api/cotizaciones/[id]` — extender a edición completa

Extiende la ruta existente (no crear una nueva) para no duplicar la lógica de estado/notas/asignado_a que ya usa `CotizacionActions.tsx`.

**Schema Zod nuevo (allowlist estricta, reemplaza el `patchSchema` actual):**

```ts
const patchSchema = z.object({
  // Datos del evento — todo editable por decisión #6
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]).optional(),
  fecha_evento: z.string().min(1).optional(),
  hora_inicio: z.string().regex(HORA_REGEX).optional(),
  hora_termino: z.string().regex(HORA_REGEX).optional(),
  lugar_evento: z.string().min(1).optional(),
  region: z.string().min(1).optional(),
  nombre_cliente: z.string().min(1).optional(),
  nombre_pareja: z.string().optional(),
  email: z.string().email().optional(),
  telefono: z.string().regex(TELEFONO_CL_REGEX).optional(),
  num_invitados: z.number().int().positive().optional(),
  servicios: z.array(z.string()).min(1).optional(),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
  // Gestión interna — ya existía
  estado: z.enum(["nueva", "en_revision", "cotizacion_enviada", "ganada", "perdida"]).optional(),
  notas_internas: z.string().optional(),
  asignado_a: z.string().uuid().nullable().optional(),
}).strict(); // rechaza cualquier campo no listado (incluye cliente_id, origen,
             // archivo_pdf_url, id, created_at, updated_at, y cualquier campo
             // que alguien intente colar — no existe "consentimiento_aceptado"
             // como columna, así que no hay nada que excluir explícitamente
             // ahí, pero .strict() es la barrera real contra cualquier campo
             // futuro que no deba ser editable desde este endpoint).
```

Reutilizar las constantes `TELEFONO_CL_REGEX` y `HORA_REGEX` ya definidas en `src/app/api/cotizaciones/route.ts` — extraerlas a un módulo compartido (ej. `src/lib/validaciones/cotizacion.ts`) para que el POST público y este PATCH no diverjan con el tiempo.

**Cambios de lógica:**
1. Agregar `requirePermission("leads", "edit")` al inicio (ver nota de seguridad en §2).
2. Antes de actualizar, leer la fila actual (`select *`) para poder calcular un diff (campos realmente modificados) — necesario para la auditoría (§4).
3. Ejecutar el `update` (puede seguir usando el cliente no-admin si RLS ya cubre esto correctamente, o migrar a `createAdminClient()` ahora que hay un `requirePermission()` explícito — recomendado usar admin client para no depender de que la política RLS conozca todas las columnas nuevas).
4. Insertar en `actividades`: `entidad_tipo: "lead"`, `tipo: "lead_editado"`, `actor_tipo: "usuario"`, `actor_id`, `datos: { campos_modificados: [...] }`.

**Efecto colateral positivo:** el Kanban de cotizaciones (`CotizacionesBoard.tsx`) ya llama a este mismo PATCH para el drag-and-drop de estado. Como hoy el PATCH no audita nada, arrastrar una tarjeta a otra columna (incluido "Perdida") no deja rastro en `actividades`. Al agregar el log genérico por diff de campos, **el cambio de estado por Kanban queda auditado gratis**, sin lógica especial para "marcar perdida" — es solo un campo más dentro del diff. Esto cierra un hueco de auditoría preexistente que ni siquiera era parte del encargo original.

### 3.2 DELETE `/api/cotizaciones/[id]` — extender las validaciones de la decisión #7

Mantener la estructura actual, agregar:

```ts
// Nuevo: solo elegible si nunca avanzó de estado
const { data: cot } = await admin.from("cotizaciones").select("estado, origen").eq("id", id).single();
if (cot?.estado !== "nueva") {
  return NextResponse.json(
    { error: "Solo se pueden eliminar solicitudes que sigan en estado 'Nueva'. Usa 'Marcar como perdida' en su lugar." },
    { status: 409 }
  );
}

// Nuevo: verificar propuestas (ya se verificaba contratos y proyectos)
const { count: propuestasCount } = await admin
  .from("propuestas").select("id", { count: "exact", head: true }).eq("cotizacion_id", id);
if (propuestasCount && propuestasCount > 0) {
  return NextResponse.json(
    { error: "No se puede eliminar: esta solicitud ya tiene una cotización (propuesta) asociada." },
    { status: 409 }
  );
}
```

El orden recomendado de los checks: `estado`, luego `propuestas`, luego `contratos`, luego `proyectos` — del más barato/común al más raro, para devolver el mensaje más útil primero (si está en "ganada" con contrato y proyecto, decirle "está en estado X" es más claro que "tiene un proyecto asociado").

**Manejo del consentimiento (depende de la decisión del cliente en §6.1):**
- Si se resuelve que el borrado de `consentimientos` se mantiene solo para el flujo de "spam confirmado" (recomendado, ver §6.1): agregar un parámetro explícito en el body del DELETE, `{ motivo: "spam" | "sin_avance" }`, obligatorio. Si `origen === "web_cotizador"` y `motivo !== "spam"`, bloquear con 409 y mensaje sugiriendo "Marcar como perdida". Si `motivo === "spam"`, mantener el comportamiento actual (borra `consentimientos` también) — es una decisión consciente y explícita del vendedor/admin, no un efecto colateral silencioso.
- Registrar el `motivo` en `actividades.datos` para trazabilidad.

### 3.3 POST `/api/admin/cotizaciones` (nueva ruta) — creación manual

**Por qué una ruta nueva y no reutilizar `/api/cotizaciones` (POST público):** esa ruta tiene honeypot, rate-limit por IP y verificación de Turnstile — mecanismos anti-spam que no aplican (ni tienen sentido) para un usuario ya autenticado del panel con permiso `leads:create`. Mezclarlos ahí obligaría a ramificar toda la ruta pública con un `if (esAdmin)`. Sigue la convención ya usada en el proyecto de separar rutas públicas (`/api/cotizaciones`) de rutas de panel (`/api/admin/*`, ej. `/api/admin/roles`, `/api/admin/ordenes-compra`).

```ts
const crearManualSchema = z.object({
  tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
  fecha_evento: z.string().min(1),
  hora_inicio: z.string().regex(HORA_REGEX),
  hora_termino: z.string().regex(HORA_REGEX),
  lugar_evento: z.string().min(1),
  region: z.string().min(1),
  nombre_cliente: z.string().min(1),
  nombre_pareja: z.string().optional(),
  email: z.string().email(),
  telefono: z.string().regex(TELEFONO_CL_REGEX),
  num_invitados: z.number().int().positive(),
  servicios: z.array(z.string()).min(1),
  descripcion: z.string().optional(),
  como_conocio: z.string().optional(),
  presupuesto_estimado: z.string().optional(),
  notas_internas: z.string().optional(), // ej. "Llamó por teléfono el 10-07"
  asignado_a: z.string().uuid().nullable().optional(),
}).strict();
```

Lógica:
1. `requirePermission("leads", "create")`.
2. Buscar-o-crear `cliente` por email — **extraer a un helper compartido** (ej. `src/lib/clientes/resolverOCrear.ts`) la lógica que hoy está duplicada conceptualmente solo en el POST público, para que esta ruta la reutilice en vez de copiarla.
3. Insertar en `cotizaciones` con `origen: "manual_admin"`, `estado: "nueva"`, `cliente_id`.
4. **No insertar fila en `consentimientos`** — comentario explícito en el código citando la decisión #8, para que un futuro desarrollador no lo trate como un bug y "arregle" agregándolo.
5. Insertar en `actividades`: `tipo: "lead_creado_manual"`, `actor_tipo: "usuario"` (no `"cliente"`, a diferencia del POST público), `actor_id`, `datos: { origen: "manual_admin", tipo_evento }`.
6. **Sin Turnstile, sin honeypot, sin rate-limit** — ya cubierto por auth + permiso.
7. Email de confirmación al cliente: **decisión a confirmar con el cliente** (ver §6.2) — por defecto, no enviarlo automáticamente (podría confundir al cliente si el vendedor todavía está completando datos, o directamente no corresponder si la solicitud nace de una llamada donde ya se conversó todo).

---

## 4. Componentes / pantallas

Patrón ya establecido en el proyecto para CRUD de panel: componentes `*Manager.tsx` con un `Dialog` de shadcn/ui para crear/editar (ver `RolesManager.tsx`, `UsuariosManager.tsx`, `ClientesManager.tsx`), formularios con `useState` plano + `fetch` + toasts `sileo` (no se usa `react-hook-form` en el panel pese a estar en `package.json` — mantener consistencia con lo existente, no introducir RHF acá).

### 4.1 Edición completa — `EditarCotizacionDialog.tsx`

- Se abre desde un botón "Editar" nuevo en `CotizacionActions.tsx` (panel de Gestión ya existente en `/admin/cotizaciones/[id]`), gated por el mismo permiso `leads:edit` que ya se resuelve server-side en la página de detalle (agregar `puedeEditar` junto a `puedeEliminar` en `src/app/admin/(protected)/cotizaciones/[id]/page.tsx`).
- Formulario agrupado visualmente igual que los pasos del cotizador público (para que el vendedor reconozca la estructura), pero como un solo formulario largo dentro del Dialog, no un wizard: Tipo de evento → Fecha/hora/lugar/región (reutilizar el mismo patrón de cascada Región→Provincia→Comuna que ya usa `SelectorUbicacionChile.tsx`, el componente que ya reemplazó el Combobox problemático dentro de modales — **usar este, no el `Combobox` que usa el cotizador público**, porque ese ya tuvo el bug de cerrar el modal al seleccionar) → Datos de contacto → Invitados → Servicios (checkboxes sobre `src/config/servicios.ts`, mismo set que `Step5Servicios.tsx`) → Descripción/Cómo nos conoció/Presupuesto.
- Al guardar: `PATCH /api/cotizaciones/[id]` con solo los campos del formulario (el schema `.strict()` del backend ya impide que se cuele nada más).
- Importante: **no mostrar ni intentar editar nada relacionado a consentimiento** — no existe ese campo en la UI de edición ni debe agregarse.

**Alternativa considerada y descartada:** página completa `/admin/cotizaciones/[id]/editar` en vez de Dialog. Se descarta por consistencia — todo el resto del panel (Roles, Usuarios, Clientes) resuelve edición de múltiples campos con Dialog scrolleable, no con ruta dedicada. Si en la práctica el formulario resulta demasiado largo para un Dialog, es una migración de bajo costo a página completa más adelante; no bloquea la decisión ahora.

### 4.2 Eliminar / marcar perdida — extender `CotizacionActions.tsx`

Cambio de diseño respecto al botón actual: hoy `puedeEliminar` solo refleja el permiso (`leads:delete`). Hay que separar **permiso** de **elegibilidad de negocio** (decisión #7):

- La página de detalle calcula server-side (además de `puedeEliminar` por permiso) un `puedeEliminarDeVerdad: boolean` = `estado === "nueva" && !propuestas?.length && !contratos?.length && !proyecto asociado`.
- En `CotizacionActions.tsx`:
  - Si `puedeEliminar` (permiso) pero **no** `puedeEliminarDeVerdad`: el botón "Eliminar solicitud" se reemplaza por un texto/aviso: *"Esta solicitud ya avanzó — no se puede eliminar. Usa el selector de Estado para marcarla como 'Perdida'."* (el selector de Estado ya está ahí mismo, arriba, sin cambios).
  - Si `puedeEliminar` **y** `puedeEliminarDeVerdad`: mostrar el botón como hoy, pero el `confirm()` debe diferenciar el mensaje según `origen` (si es `web_cotizador`, advertir explícitamente que se perderá la evidencia de consentimiento — ver §6.1; si es `manual_admin`, el mensaje actual alcanza).
- No hace falta ningún botón nuevo para "marcar perdida" — ya es un valor más del `<Select>` de Estado existente.

### 4.3 Crear manual — `CrearCotizacionManualDialog.tsx`

- Botón "+ Nueva solicitud manual" en el header de `/admin/cotizaciones/page.tsx` (junto al contador "N en total"), visible solo si `puedeCrear` (calculado server-side igual que `puedeEliminar` en el detalle, vía `supabase.rpc("has_permission", { p_recurso: "leads", p_accion: "create" })`), pasado como prop a un wrapper cliente pequeño que envuelve `CotizacionesBoard` + el botón.
- Mismo set de campos que el formulario de edición (§4.1), sin campos de gestión interna salvo `notas_internas` (con placeholder tipo "Ej: Cliente llamó por teléfono el 10/07, pidió...") y `asignado_a` (opcional, para autoasignarse).
- Al guardar exitosamente: `router.push` al detalle de la cotización recién creada (`/admin/cotizaciones/[id]`), igual que el flujo esperado de cualquier alta.

---

## 5. Auditoría (tabla `actividades`)

Mismo mecanismo que D8a (decisión #9), sin tabla nueva ni columnas nuevas.

| Acción | `entidad_tipo` | `tipo` | `actor_tipo` | `datos` |
|---|---|---|---|---|
| Editar cotización completa (incluye cambios de estado vía Kanban) | `"lead"` | `"lead_editado"` | `"usuario"` | `{ campos_modificados: string[] }` |
| Eliminar de verdad | `"lead"` | `"lead_eliminado"` | `"usuario"` | `{ motivo }` (si se adopta §3.2) |
| Crear manualmente | `"lead"` | `"lead_creado_manual"` | `"usuario"` | `{ origen: "manual_admin", tipo_evento }` |

Estos tres `tipo` nuevos/reutilizados aparecerán automáticamente en la pestaña "Actividad" del detalle de la cotización, porque esa pestaña ya lee todo lo que caiga en `actividades` con `entidad_id` igual al id de la cotización (`src/app/admin/(protected)/cotizaciones/[id]/page.tsx`, líneas ~78-88) — no hace falta tocar esa consulta. Sí puede hacer falta revisar `ActividadTimeline.tsx` para agregar un ícono/label legible para `lead_editado` y `lead_creado_manual` si el componente mapea tipos a texto explícitamente (verificar al construir).

---

## 6. Riesgos y decisiones a confirmar con el cliente antes de programar

### 6.1 — La más importante: ¿qué pasa con el consentimiento al eliminar una solicitud web que nunca avanzó?

El código ya construido (pendiente de desplegar) borra la fila de `consentimientos` como parte de cualquier eliminación exitosa, sin distinguir origen. Esto es coherente con "eliminar solicitudes falsas o spam" (el caso para el que se construyó), pero decisión #7 no distingue por `origen` — tal como está escrita, cualquier solicitud "nueva" sin propuesta/contrato/proyecto es eliminable, incluida una real que llegó por la web y que un vendedor simplemente decide borrar en vez de marcar "perdida".

**Dos caminos:**
- **Opción A (mínimo cambio):** dejar el comportamiento actual tal cual, solo agregando los checks de `propuestas` y `estado`. Cualquier solicitud elegible —web o manual— se puede borrar de verdad, y eso borra también su consentimiento. Riesgo: se pierde evidencia legal de una solicitud real por una acción de un vendedor sin fricción adicional.
- **Opción B (recomendada, más fricción intencional):** el DELETE exige un `motivo` explícito en el body. Si `origen === "web_cotizador"`, solo se permite el borrado real cuando `motivo === "spam"` (flujo ya construido, ahora explícito en vez de implícito); para cualquier otro motivo con una solicitud web, se bloquea y se sugiere "Marcar como perdida". Las solicitudes `origen === "manual_admin"` (sin consentimiento que perder) se pueden borrar de verdad sin esa restricción.

Este documento recomienda la Opción B porque resuelve la contradicción ya anotada en la propia bitácora del proyecto sin inventar mecanismos nuevos — reutiliza `origen`, que ya existe. Pero es una decisión de producto/legal, no puramente técnica, y debe confirmarse con el cliente antes de programar.

### 6.2 — ¿Se envía correo de confirmación al cliente cuando se crea una solicitud manual?

El POST público envía dos correos (equipo + cliente) al recibir una solicitud real. Para la creación manual, enviar el correo "cliente" automáticamente podría ser confuso (el cliente ya habló por teléfono, recibir un correo de "recibimos tu solicitud web" no calza) o deseable (deja un registro por escrito de lo conversado). Definir: no enviar nada, enviar una variante de correo distinta, o dejarlo como checkbox opcional en el formulario de creación manual.

### 6.3 — ¿El vendedor puede reasignar/editar el `cliente_id` al editar una solicitud?

El formulario de edición completa (§4.1) edita los campos propios de `cotizaciones`, no cambia a qué `Cliente` está vinculada (`cliente_id` queda fuera del `.strict()` schema a propósito). Si en el futuro se necesita "esta solicitud en realidad es de otro cliente ya existente", eso es una operación distinta y más delicada (afecta historial, contratos, facturación) — se recomienda dejarla explícitamente fuera de alcance de D8b y, si hace falta, tratarla como una etapa separada.

### 6.4 — Verificación pendiente de RLS

Antes de tocar el PATCH, usar el MCP de Supabase (`list_tables` + inspección de policies, o `execute_sql` contra `pg_policies`) para confirmar qué política gobierna hoy `UPDATE` sobre `cotizaciones` — no está en `migrations.sql` porque probablemente se aplicó directo en Supabase antes de que existiera ese archivo incremental (mismo patrón que ya pasó una vez con `dias_bloqueados`, según la bitácora D3). Si la política es más permisiva de lo esperado (mismo tipo de hallazgo que ya ocurrió en D8a con roles/permisos), corregirla como parte de esta etapa.

---

## 7. Orden de construcción recomendado

1. **Verificación previa (sin código):** confirmar con Supabase MCP la política RLS real de `UPDATE`/`INSERT`/`DELETE` sobre `cotizaciones` y `consentimientos`. Confirmar con el cliente las decisiones §6.1 y §6.2 (bloqueantes para el diseño exacto del DELETE y del POST manual).
2. **Backend — PATCH extendido** (§3.1): schema `.strict()`, `requirePermission`, diff para auditoría, insert en `actividades`. Es la base que reutilizan tanto "editar" como (gratis) el Kanban.
3. **Backend — DELETE extendido** (§3.2): checks de `estado`/`propuestas`, y la lógica de `motivo`/`origen` según lo resuelto en 6.1.
4. **Backend — POST manual** (§3.3): nueva ruta `/api/admin/cotizaciones`, helper compartido de resolución de cliente.
5. **Frontend — Editar** (§4.1): `EditarCotizacionDialog.tsx` + botón en `CotizacionActions.tsx` + `puedeEditar` en la página de detalle.
6. **Frontend — Eliminar/marcar perdida** (§4.2): ajustar `CotizacionActions.tsx` para separar permiso de elegibilidad, mensajes diferenciados.
7. **Frontend — Crear manual** (§4.3): `CrearCotizacionManualDialog.tsx` + botón en el listado + `puedeCrear`.
8. **Auditoría — pulido** (§5): revisar `ActividadTimeline.tsx` para labels legibles de los `tipo` nuevos.
9. **Pruebas de punta a punta en navegador** (mismo estándar que las etapas anteriores): crear manual → editar completo → intentar eliminar una que ya avanzó (debe bloquear y sugerir "perdida") → marcar perdida → crear una elegible y eliminarla de verdad → confirmar en cada paso que `actividades` registra lo esperado y que el rol sin permiso `leads:edit`/`create`/`delete` no puede hacer nada de esto.
10. Limpiar datos de prueba, actualizar `CRM-PROGRESO.md` marcando D8b completa con el mismo formato usado para D8a.

---

## 8. Resumen de lo que NO hace falta construir

Para dejarlo explícito y evitar sobre-ingeniería (regla de este agente: "no architecture astronautics"):

- Ninguna migración SQL (columnas ya existen: `origen`, `estado` con valor `"perdida"`).
- Ningún `RecursoCrm` ni `AccionCrm` nuevo en el sistema de permisos de D8a.
- Ningún mecanismo nuevo de consentimiento para la creación manual (decisión #8 es explícita: no inventar uno).
- Ningún botón nuevo para "marcar perdida" (ya es un valor del selector de Estado existente).
- Ninguna reescritura del wizard público del cotizador — el formulario de edición/creación del panel es un componente nuevo que reutiliza configuración (`servicios.ts`, `SelectorUbicacionChile.tsx`) pero no el `CotizadorWizard` en sí (ese tiene lógica de localStorage/pasos que no aplica al panel).
