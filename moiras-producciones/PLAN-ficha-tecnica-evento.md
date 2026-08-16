# Plan de arquitectura: Ficha Técnica del Evento (Anexo A del Contrato)

> Documento de planificación técnica. NO implementado todavía — es la referencia para retomar la
> construcción en otra sesión. Generado por revisión de `src/components/admin/ContratoPDF.tsx`,
> `src/lib/contratos/plantilla.ts`, `src/app/contrato/[token]/page.tsx` y
> `src/lib/contratos/automatizacion.ts`.

## 0. El hallazgo (por qué existe este plan)

El contrato (`ContratoPDF.tsx` cláusulas 1.1/1.2/1.3, y el mismo texto en `plantilla.ts`) dice tres
veces que "se adjunta como **Anexo A — Ficha Técnica del Evento** y forma parte integrante de este
contrato". Ese anexo **nunca se genera, nunca se muestra al cliente y nunca se firma junto con el
contrato**. El cliente está firmando un documento que referencia legalmente un anexo que no existe.

El fix real no es solo "agregar una tabla al PDF admin". El contenido legalmente vinculante del
contrato es el HTML que genera `renderContratoHtml()` en `src/lib/contratos/plantilla.ts`, invocado
desde `src/app/api/contrato/[token]/rut/route.ts`, cuyo hash SHA-256 (`hash_documento`) es lo que se
firma en `src/app/api/contrato/[token]/otp/verificar-y-firmar/route.ts`. **Si el Anexo A no se agrega
también a ese HTML, el hash firmado sigue sin cubrir el anexo y el hallazgo legal sigue sin
resolverse**, aunque el PDF descargable admin se vea bien. Este plan trata ese punto como no
negociable (ver sección 7).

## 1. Colisión de nombres a resolver antes de construir (léelo primero)

El código actual **ya usa "Ficha Técnica" para otra cosa**: la OCI post-firma (`oci` / `oci_items`),
operativa/de bodega. Ejemplo real: el mensaje de error en
`src/app/api/admin/oci-items/[id]/route.ts` dice *"Sin permiso para editar la ficha técnica"*
refiriéndose a la OCI, no a lo que construiremos acá.

Vamos a tener **dos conceptos distintos llamados parecido**:
- La OCI (`oci`/`oci_items`) — ficha técnica **operativa**, post-firma, para bodega/proveedores.
- La nueva Ficha Técnica del Evento (`fichas_tecnicas`/`ficha_tecnica_items`) — anexo **legal**,
  pre-firma, ítems + plano + fotos + notas técnicas.

**Recomendación:** en toda la UI nueva usar el rótulo "Ficha Técnica del Evento" (nunca solo "Ficha
Técnica" a secas) y considerar renombrar en una limpieza aparte el rótulo actual de la OCI en
`proyectos/[id]/page.tsx` a algo como "Ficha Técnica Operativa (Bodega)" para que un vendedor y un
productor no confundan una con otra en una conversación. **Esto se debe confirmar con el cliente
antes de programar** — es una decisión de producto, no solo de nombres de variables.

## 2. Modelo de datos

### 2.1 Tabla `fichas_tecnicas` (1:1 con `cotizaciones`)

```sql
CREATE TABLE fichas_tecnicas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cotizacion_id UUID NOT NULL UNIQUE REFERENCES cotizaciones(id) ON DELETE CASCADE,
  propuesta_id UUID NOT NULL REFERENCES propuestas(id) ON DELETE RESTRICT,
  contrato_id UUID REFERENCES contratos(id) ON DELETE SET NULL,

  -- Ítems: vinculantes al firmar (ver 2.2). Se congelan al generar el contrato.
  items_congelados_en TIMESTAMPTZ,

  -- Plano del venue (Fase B) — un solo salón rectangular por ahora (ver riesgo #6)
  ancho_salon_m NUMERIC(6,2),
  largo_salon_m NUMERIC(6,2),
  plano_elementos JSONB NOT NULL DEFAULT '[]'::jsonb,
  plano_exportado_path TEXT,           -- PNG estático generado por el canvas, para el PDF
  plano_actualizado_en TIMESTAMPTZ,

  notas_tecnicas TEXT,

  creado_por UUID REFERENCES usuarios_crm(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER fichas_tecnicas_updated_at
  BEFORE UPDATE ON fichas_tecnicas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

Por qué 1:1 con `cotizacion_id` (no con `contrato_id`): la Ficha Técnica se arma **antes** de que
exista fila en `contratos` (decisión 1 y 11 del cliente: se construye en la pestaña de la
Cotización, habilitada apenas hay una Cotización/Propuesta aprobada). `contrato_id` se rellena
recién cuando se genera el contrato (ver 4).

### 2.2 Tabla `ficha_tecnica_items`

```sql
CREATE TABLE ficha_tecnica_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ficha_tecnica_id UUID NOT NULL REFERENCES fichas_tecnicas(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  cantidad NUMERIC NOT NULL,
  precio_unitario NUMERIC NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Misma forma que `propuesta_items` y `oci_items` a propósito — son la misma "forma de línea de
ítem" en las 3 tablas, lo que hace trivial copiar de una a otra.

### 2.3 Tabla `ficha_tecnica_fotos` (Fase B)

```sql
CREATE TABLE ficha_tecnica_fotos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ficha_tecnica_id UUID NOT NULL REFERENCES fichas_tecnicas(id) ON DELETE CASCADE,
  archivo_path TEXT NOT NULL,
  descripcion TEXT,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

Bucket privado nuevo `ficha-tecnica` (mismo patrón que `proveedor-documentos` /
`personal-documentos`): nunca URL pública guardada, siempre `createSignedUrl(path, 60)` bajo
`requirePermission`. Estructura de paths: `{ficha_tecnica_id}/fotos/{uuid}.{ext}` y
`{ficha_tecnica_id}/plano.png`.

### 2.4 `plano_elementos` — forma del JSON

Se decide guardar el plano completo como **un solo blob JSONB** en `fichas_tecnicas.plano_elementos`
(no una tabla normalizada por elemento). Razones: los elementos son heterogéneos (un Muro LED
necesita campos que una mesa no tiene), nada fuera de esta pantalla necesita hacer JOIN contra un
elemento individual del plano, y el propio pedido del cliente ya lo describe como "JSON con la
lista de elementos y sus propiedades". Si en el futuro se necesita auditar/reportar elementos
individuales a través de proyectos, se puede migrar a tabla normalizada sin tocar el resto del
sistema (el campo es opaco para todo lo demás).

Forma de cada elemento:

```jsonc
{
  "id": "uuid-generado-en-cliente",
  "tipo": "mesa_redonda" | "mesa_rectangular" | "escenario" | "pista_baile"
        | "barra" | "dj" | "entrada" | "muro_led" | "otro",
  "x": 4.2,          // metros, centro del elemento
  "y": 2.1,          // metros, centro del elemento
  "ancho": 1.5,       // metros
  "alto": 1.5,        // metros
  "rotacion": 0,      // grados, 0-359
  "etiqueta": "Mesa 3" ,       // opcional, texto libre
  "propiedades": {
    // solo para tipo === "muro_led":
    "moduloAnchoMm": 500,
    "moduloAltoMm": 500,
    "columnas": 6,
    "filas": 4
    // "ancho"/"alto" del elemento se derivan de esto (ver 5)
  }
}
```

### 2.5 Cambios en tablas existentes

- `contratos`: agregar columna `ficha_tecnica_id UUID REFERENCES fichas_tecnicas(id)`.
- `oci`: agregar columna `ficha_tecnica_id UUID REFERENCES fichas_tecnicas(id)` (trazabilidad —
  desde el proyecto se puede volver a ver el plano/fotos originales sin duplicar datos).

### 2.6 RLS y permisos nuevos

Nuevo recurso `ficha_tecnica` en el enum `RecursoCrm` (`src/types/index.ts`) y en
`RECURSOS_CRM` (`src/config/recursos-crm.ts`, grupo `"Operación"`, label "Ficha Técnica del
Evento"). Políticas RLS mismo patrón que `bodega_items`/`proveedor_documentos`:

```sql
ALTER TABLE fichas_tecnicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ficha_tecnica_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ficha_tecnica_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fichas_tecnicas select" ON fichas_tecnicas FOR SELECT
  USING (has_permission('ficha_tecnica', 'read'));
CREATE POLICY "fichas_tecnicas insert" ON fichas_tecnicas FOR INSERT
  WITH CHECK (has_permission('ficha_tecnica', 'create'));
CREATE POLICY "fichas_tecnicas update" ON fichas_tecnicas FOR UPDATE
  USING (has_permission('ficha_tecnica', 'edit')) WITH CHECK (has_permission('ficha_tecnica', 'edit'));
-- (mismo patrón para ficha_tecnica_items y ficha_tecnica_fotos, con 'edit' para insert/delete
--  de líneas ya que no son un recurso con "create" propio distinto del padre)

-- Storage bucket privado
CREATE POLICY "ficha_tecnica storage select" ON storage.objects FOR SELECT
  USING (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'read'));
CREATE POLICY "ficha_tecnica storage insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica storage delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'edit'));
```

`rol_permisos` por defecto (mismo criterio que Bodega/Proveedores/Personal, decisión 8 del
cliente): Administrador con acceso total vía `es_admin` (bypass ya existente en `has_permission()`,
igual que en el resto del sistema); Producción con `read`+`create`+`edit` (sin `delete`, para no
perder trazabilidad de un documento con valor legal); Ventas y Finanzas solo `read`.

## 3. Qué cambia en `crearProyectoYOciDesdeContrato`

Archivo: `src/lib/contratos/automatizacion.ts`. Hoy (líneas 82-97) copia directo de
`propuesta_items` filtrando por `contrato.propuesta_id`. Cambia a:

1. Al leer el contrato (línea ~14-18), también traer `ficha_tecnica_id`.
2. Si `contrato.ficha_tecnica_id` es null → `throw new Error(...)` (no debería pasar nunca si el
   punto 4 de abajo se implementa — pero es la red de seguridad de que jamás se abra un proyecto sin
   Ficha Técnica real detrás).
3. Reemplazar la consulta a `propuesta_items` por una a `ficha_tecnica_items` filtrando por
   `ficha_tecnica_id = contrato.ficha_tecnica_id`.
4. El insert a `oci_items` queda igual (mismo mapeo `descripcion`, `cantidad`,
   `precio_unitario_estimado` ← `precio_unitario`, `orden`) — la forma de la línea no cambia, solo
   la tabla de origen.
5. Al crear la fila `oci` (línea ~72-76), agregar `ficha_tecnica_id: contrato.ficha_tecnica_id` en
   el insert, para la trazabilidad mencionada en 2.5.

`propuesta_items` deja de ser la fuente de la OCI. Sigue existiendo tal cual para lo que ya hace hoy
(la Cotización enviada al cliente).

## 4. Precondición al generar el contrato

Archivo: `src/app/api/admin/contratos/route.ts` (`POST`). Hoy solo valida que la propuesta esté
`aprobada`. Se agrega, después de esa validación:

1. Buscar `fichas_tecnicas` por `cotizacion_id = propuesta.cotizacion_id`.
2. Si no existe, o existe pero `ficha_tecnica_items` está vacío → `409` con mensaje "Completa la
   Ficha Técnica del Evento (pestaña 'Ficha Técnica') antes de generar el contrato." — esto obliga a
   producción/admin a pasar por la nueva pestaña primero, exactamente lo que pide la decisión 4 del
   cliente ("Contrato y Ficha Técnica se crean juntos, en el mismo paso").
3. Al crear la fila `contratos` exitosamente: `UPDATE fichas_tecnicas SET contrato_id = <nuevo id>,
   items_congelados_en = now() WHERE id = <ficha_tecnica_id>` — congela la tabla de ítems (ver
   riesgo/trade-off #7 sobre qué pasa si luego se genera una v2 del contrato).
4. `ContratoForm.tsx` (client component) debe reflejar esto: si la Ficha Técnica no existe o no
   tiene ítems, deshabilitar el botón "Generar y enviar contrato" y mostrar un mensaje que apunte a
   la pestaña "Ficha Técnica".

## 5. Librería para el editor de plano — decisión: **react-konva**

Opciones evaluadas:

| | react-konva | fabric.js |
|---|---|---|
| Integración con React | Primera clase — reconciliador React propio, el estado del canvas se maneja 100% desde props/state de React (`<Rect x={el.x} .../>`), encaja con el resto del código (Server Components leen, Client Components mutan) | Modelo imperativo (`canvas.add(obj)`, mutación directa de objetos); sincronizar con React state requiere código de "puente" manual |
| Rotar/redimensionar | `Transformer` de Konva da handles de rotación+resize listos, atado a cualquier shape seleccionado | Controles de selección propios también listos por defecto, un poco menos código para lo básico |
| Exportar a imagen estática | `stage.toDataURL()` / `toImage()` nativo — exactamente lo que se necesita para el PNG que va al PDF | `canvas.toDataURL()` equivalente |
| Snapping/límites (metros→px) | `dragBoundFunc` por nodo, fácil de implementar la conversión de escala | Requiere lógica manual similar |
| Peso/madurez | Muy usado específicamente para editores de layout/seating chart — el caso de uso de este ítem es su ejemplo de libro de texto | También maduro, más orientado a edición gráfica general (imágenes, filtros) |

**Elección: react-konva.** El resto del código de este proyecto es fuertemente "declarativo React"
(estado en el componente, no manipulación imperativa de DOM/canvas), y react-konva es el que mejor
calza con eso. Fabric.js sería razonable como alternativa si el equipo prefiriera menos código de
"pegamento" para los controles de selección por defecto, pero el costo de sincronizar su modelo
imperativo con Next/React lo hace más frágil de mantener en este codebase.

**Riesgo a verificar antes de empezar la Fase B:** el proyecto usa `react": "19.2.4"` y
`next: 16.2.9`. react-konva ha tenido históricamente versiones específicas por major de React;
confirmar que la versión publicada de `react-konva` declara soporte/peerDependency para React 19
antes de instalar — es la primera tarea de la Fase B (spike de 30 minutos), no asumir que "última
versión" simplemente funciona.

Conversión metros↔píxeles: un solo factor de escala configurable (`pixelsPorMetro`, ej. 60px/m para
un salón de 15m se renderiza en ~900px de ancho), aplicado tanto a las dimensiones del salón como a
`x`/`y`/`ancho`/`alto` de cada elemento al dibujar; los valores que se guardan en BD siempre están en
metros, nunca en píxeles (el factor de escala es solo de la capa de presentación).

## 6. Validación de superposición/espacio (aviso, nunca bloqueo)

Mismo criterio que ya existe en Bodega (sobre-reserva) y Agenda (choques de fecha): se calcula y se
muestra, pero **nunca impide guardar**.

- **Fuera del salón:** con `ancho_salon_m`/`largo_salon_m` como el rectángulo disponible (asumiendo
  origen en `(0,0)`), calcular las 4 esquinas del rectángulo rotado de cada elemento
  (`x,y` = centro, `ancho/2`, `alto/2`, rotado por `rotacion`) y verificar si alguna esquina cae
  fuera de `[0, ancho_salon_m] x [0, largo_salon_m]`.
- **Superposición entre elementos:** para el MVP del editor, comparar **bounding boxes sin rotación**
  (rápido de construir, cero dependencias nuevas). Es una aproximación: con elementos muy rotados
  puede haber falsos positivos/negativos leves. Como es solo un aviso visual (nunca bloquea guardar),
  es aceptable para partir. Si en el uso real molesta, la mejora es reemplazar esa función por un
  chequeo SAT (Separating Axis Theorem) para rectángulos rotados — cambio acotado a una sola función
  pura, no toca el resto del editor.
- Ambos chequeos corren 100% en cliente (JS puro, sin round-trip a servidor), recalculando en cada
  `onDragMove`/`onTransform` (con throttle), marcando el elemento en conflicto con un borde rojo y un
  badge, sin bloquear el `onDragEnd` ni el guardado.

## 7. Muro LED

Elemento con `tipo: "muro_led"` y `propiedades: { moduloAnchoMm, moduloAltoMm, columnas, filas }`.

- `ancho` (m) = `moduloAnchoMm * columnas / 1000`
- `alto` (m) = `moduloAltoMm * filas / 1000`

Estos valores derivados se guardan como el `ancho`/`alto` normal del elemento para que participe de
las mismas validaciones de superposición/límites que cualquier otro objeto del plano — no es un tipo
especial para efectos de colisión, solo para efectos de cómo se calculan sus dimensiones y qué
formulario de edición muestra (columnas/filas/tamaño de módulo en vez de ancho/alto directos).

**Punto abierto a confirmar con el cliente:** con los datos pedidos (tamaño de módulo en mm +
columnas/filas) se puede calcular el **tamaño físico total** (ej. "3.0 m × 2.0 m"), pero **no** una
resolución en píxeles real — eso requiere además el *pixel pitch* del módulo (dato típico en
specs de pantallas LED, ej. P2.6/P3.9/P4.8), que no está en el pedido original. Antes de construir
esto hay que confirmar si "resolución total aproximada" significa tamaño físico (ya cubierto) o
resolución en píxeles (requeriría agregar un campo opcional "pixel pitch (mm)" por módulo).

## 8. Rutas API nuevas

Todas bajo `requirePermission("ficha_tecnica", accion)`, mismo patrón que
`src/lib/crm/auth.ts` ya usa en el resto del admin.

| Ruta | Método | Acción | Notas |
|---|---|---|---|
| `/api/admin/fichas-tecnicas` | `POST` | create | Body `{ cotizacion_id }`. Idempotente: si ya existe la retorna; si no, exige una propuesta `aprobada` y siembra `ficha_tecnica_items` copiando de `propuesta_items` |
| `/api/admin/fichas-tecnicas/[id]` | `PATCH` | edit | Actualiza `ancho_salon_m`, `largo_salon_m`, `notas_tecnicas` |
| `/api/admin/fichas-tecnicas/[id]/items` | `PUT` | edit | Reemplaza la lista completa de ítems (delete + insert atómico) — mismo patrón "arma la tabla completa en el cliente, envía una vez" que ya usa `ContratoForm.tsx` con los hitos. Devuelve `409` si `items_congelados_en` ya está seteado |
| `/api/admin/fichas-tecnicas/[id]/plano` | `PUT` | edit | Guarda `plano_elementos` (jsonb) completo. Nunca se congela, editable después de firmado (decisión 7 del cliente) |
| `/api/admin/fichas-tecnicas/[id]/plano/exportar` | `POST` | edit | Recibe el PNG (dataURL de `stage.toDataURL()`), lo sube al bucket `ficha-tecnica`, guarda `plano_exportado_path` |
| `/api/admin/fichas-tecnicas/[id]/fotos` | `POST` | edit | Subida de foto, multipart — mismo patrón que `proveedores/[id]/documentos` |
| `/api/admin/fichas-tecnicas/fotos/[fotoId]` | `GET` | read | Signed URL de 60s, igual patrón que documentos de proveedor |
| `/api/admin/fichas-tecnicas/fotos/[fotoId]` | `DELETE` | edit | Elimina de Storage + fila |
| `/api/pdf/ficha-tecnica/[id]` | `GET` | read | Genera y descarga el PDF "Ficha Técnica del Evento" (sesión admin requerida — ver riesgo #3 sobre si además hace falta una página pública) |

Cambios en rutas existentes (no nuevas, pero con contrato modificado):

- `POST /api/admin/contratos` — precondición de la sección 4.
- `POST /api/contrato/[token]/rut` — pasa `ficha_tecnica_items` a `renderContratoHtml()`.
- `GET /api/pdf/contrato/[id]` y `GET /api/pdf/contrato/token/[token]` — pasan los mismos ítems a
  `ContratoPDF`.

## 9. Cambios en `ContratoPDF.tsx` y en `plantilla.ts` (el fix legal real)

**Ambos archivos deben cambiar juntos** — ver sección 0. Si solo se cambia `ContratoPDF.tsx`, el PDF
admin se ve bien pero el documento que el cliente realmente firma (el HTML de `plantilla.ts`, hasheado
y firmado) sigue sin Anexo A, y el hallazgo legal persiste.

- `src/lib/contratos/plantilla.ts`: `DatosContrato` gana un campo
  `items: { descripcion: string; cantidad: number; precioUnitario: number }[]`. En
  `renderContratoHtml()`, inmediatamente después del párrafo de la cláusula 1.1 (que ya menciona
  "Anexo A"), insertar un `<h2>Anexo A — Ficha Técnica del Evento</h2>` con una `<table>` de ítems
  (mismo patrón que la tabla de hitos que ya existe ahí: `descripcion | cantidad | precio unitario |
  subtotal`, más una fila de total), antes de la cláusula 1.2/1.3.
- `src/app/api/contrato/[token]/rut/route.ts`: junto a la consulta de `hitos` (línea ~89-93), agregar
  una consulta a `ficha_tecnica_items` vía `contrato.ficha_tecnica_id` y pasarla como `items` a
  `renderContratoHtml()`.
- `src/components/admin/ContratoPDF.tsx`: `Props` gana `items: FichaTecnicaItem[]`. Se renderiza una
  tabla nueva (reusando `pdfSharedStyles.tableHeader`/`tableRow`, igual que la tabla de hitos que ya
  existe en este mismo componente) bajo un nuevo `<Text style={styles.h2}>Anexo A — Ficha Técnica del
  Evento</Text>`, ubicada justo después del párrafo de la cláusula 1.1.
- `src/app/api/pdf/contrato/[id]/route.ts` y `src/app/api/pdf/contrato/token/[token]/route.ts`:
  agregar el `select` a `ficha_tecnica_items` (vía `contrato.ficha_tecnica_id`) y pasarlo como prop.

## 10. Nuevo componente `FichaTecnicaPDF.tsx`

`src/components/admin/pdf/FichaTecnicaPDF.tsx` (o junto a los otros 4 en
`src/components/admin/`), reusando exactamente los mismos bloques compartidos que ya usan los otros
4 PDF vía `PdfBrand.tsx`: `PdfDocHeader` (folio + metadatos), tabla de ítems (mismo estilo que
`pdfSharedStyles.tableHeader/tableRow`), `PdfTotalsIva` para el total, `PdfFooter`. Contenido:

1. Cabecera con folio — **usar un folio secuencial real** (mismo criterio que
   `calcularFolioCotizacion()` en `src/app/api/pdf/[id]/route.ts`, no un fragmento de UUID como hace
   hoy `ContratoPDF.tsx` con `folioCorto`; ver nota del hallazgo menor #1 en el encargo).
2. Datos del evento (tipo, fecha, horario, lugar) — mismos helpers `formatFechaEventoCorta`,
   `formatHorarioEvento`.
3. Tabla de ítems (idéntica fuente de datos que el Anexo A del contrato).
4. Notas técnicas (texto libre).
5. Fotos del lugar (Fase B).
6. Plano exportado, imagen estática (Fase B) — el cliente nunca ve el editor interactivo, solo esta
   imagen ya renderizada (decisión 9 del cliente).

## 11. Nueva pestaña "Ficha Técnica" en `cotizaciones/[id]/page.tsx`

Archivo: `src/app/admin/(protected)/cotizaciones/[id]/page.tsx`. Agregar
`<TabsTrigger value="ficha-tecnica">Ficha Técnica</TabsTrigger>` entre "Cotizaciones" (propuestas) y
"Contratos" (línea ~117-122 hoy). La Server Component ya trae `propuestas` — se agrega una consulta
más:

```ts
const { data: fichaTecnica } = await supabase
  .from("fichas_tecnicas")
  .select("*, ficha_tecnica_items(*)")
  .eq("cotizacion_id", id)
  .maybeSingle();
```

Contenido del `TabsContent`:

- Si no hay `fichaTecnica` y no hay propuesta aprobada → mensaje "Aprueba una cotización para
  habilitar la Ficha Técnica del Evento".
- Si no hay `fichaTecnica` pero sí una propuesta aprobada → botón "Iniciar Ficha Técnica" (client
  component) que llama `POST /api/admin/fichas-tecnicas` y hace `router.refresh()`.
- Si existe → `<FichaTecnicaItemsEditor>` (tabla editable, mismo patrón visual que los hitos de
  `ContratoForm.tsx`; de solo lectura con nota "Congelada al generar el contrato" si
  `items_congelados_en` no es null), `<FichaTecnicaVenueForm>` (ancho/largo del salón),
  `<FichaTecnicaNotas>` (textarea), `<FichaTecnicaFotos>` (Fase B), `<FichaTecnicaPlanoEditor>` (Fase
  B, canvas react-konva), y un link de descarga a `/api/pdf/ficha-tecnica/[id]`.

## 12. Orden de construcción recomendado

### Fase A — resuelve el hallazgo legal (prioridad máxima, primera entrega)

1. Migración SQL: `fichas_tecnicas`, `ficha_tecnica_items`, columnas `ficha_tecnica_id` en
   `contratos` y `oci`, RLS, recurso `ficha_tecnica` en tipos/`recursos-crm.ts`/`rol_permisos`.
2. `POST /api/admin/fichas-tecnicas` (crear + sembrar desde `propuesta_items`) y
   `PUT /api/admin/fichas-tecnicas/[id]/items`.
3. Pestaña "Ficha Técnica" en `cotizaciones/[id]/page.tsx` con editor de ítems + notas técnicas
   (sin plano ni fotos todavía).
4. Precondición en `POST /api/admin/contratos` (sección 4) + deshabilitar botón en `ContratoForm.tsx`
   si falta la Ficha Técnica.
5. `crearProyectoYOciDesdeContrato` copiando desde `ficha_tecnica_items` (sección 3).
6. **El cambio crítico:** `plantilla.ts` + `/api/contrato/[token]/rut/route.ts` con el Anexo A
   embebido en el HTML hasheado/firmado (sección 9).
7. `ContratoPDF.tsx` + sus dos rutas de descarga, con la misma tabla (sección 9).
8. `FichaTecnicaPDF.tsx` (solo ítems + notas técnicas, sin fotos/plano todavía) +
   `GET /api/pdf/ficha-tecnica/[id]`.

Al cerrar la Fase A: el contrato ya no referencia un anexo inexistente, hay una sola fuente de
verdad de ítems desde la Cotización hasta la OCI, y lo que el cliente firma realmente incluye el
Anexo A. **Esto ya resuelve el hallazgo legal por sí solo, sin tocar el editor de plano.**

### Fase B — plano interactivo, fotos, Muro LED (funcionalidad operativa, no bloquea lo legal)

1. Spike: confirmar que `react-konva` soporta React 19.2.4 / Next 16.2.9 antes de instalar nada más.
2. Migración: `ancho_salon_m`, `largo_salon_m`, `plano_elementos`, `plano_exportado_path` en
   `fichas_tecnicas`; tabla `ficha_tecnica_fotos`; bucket privado `ficha-tecnica`.
3. Editor visual: paleta de elementos, drag/rotate/resize con `Transformer`, conversión metros↔px,
   validación de superposición/límites (aviso, nunca bloqueo).
4. Elemento Muro LED con su calculadora (sección 7) — confirmar antes el punto abierto sobre
   "resolución".
5. Exportar canvas a PNG y subirlo (`plano/exportar`).
6. Subida de fotos del lugar.
7. Ampliar `FichaTecnicaPDF.tsx` con plano exportado + fotos.

Esta separación responde directamente la pregunta del encargo: sí, el editor de plano con medidas
reales y el Muro LED se pueden — y conviene — construir en una segunda etapa separada de la tabla de
ítems, que es lo urgente.

## 13. Riesgos y trade-offs a decidir con el cliente antes de construir

1. **Colisión de nombres** (sección 1): "Ficha Técnica" ya nombra hoy a la OCI operativa. Decidir si
   se renombra esa UI existente para evitar confusión con la nueva.
2. **Nueva versión de contrato:** si se genera un contrato v2 sobre la misma cotización, ¿se reabre
   la misma `fichas_tecnicas` (poniendo `items_congelados_en = null` de nuevo) o cada versión de
   contrato tiene su propia fila? Afecta si `fichas_tecnicas.contrato_id` debe ser histórico o 1:1.
   Este plan asume reabrir la misma fila; confirmar.
3. **¿Página pública para la Ficha Técnica del Evento?** El encargo no especifica si el cliente
   necesita un link propio (como `/contrato/[token]`) para ver/descargar este PDF, o si el equipo
   simplemente se lo comparte por correo/WhatsApp una vez generado. Este plan asume, para el MVP,
   que basta con descarga desde el panel admin (sesión requerida) — una página pública tipo token
   quedaría para una fase posterior si se confirma que se necesita.
4. **Superposición aproximada:** el chequeo de colisión del MVP usa bounding boxes sin rotación, no
   un algoritmo geométrico exacto (SAT) para rectángulos rotados. Es solo un aviso, nunca un bloqueo,
   así que el costo de la imprecisión es bajo, pero el cliente debe saber que existe esa limitación
   inicial.
5. **"Resolución" del Muro LED:** con los datos pedidos se puede calcular tamaño físico, no
   resolución en píxeles real (sección 7). Confirmar qué se espera mostrar.
6. **Salón rectangular único:** el modelo asume un espacio rectangular simple. Venues con forma
   irregular quedan fuera de alcance salvo pedido expreso.
7. **Momento del congelamiento de ítems:** se congelan al generar el contrato (cuando se envía al
   cliente), no al firmarlo. Si producción comete un error después de enviar el contrato, deshacer
   el congelamiento requiere una acción explícita (ej. un botón solo-admin "descongelar ítems", no
   contemplado todavía en este plan) — confirmar si hace falta y quién puede hacerlo.

## 14. Notas menores (no son el foco, mencionadas solo si el plan las toca)

- El folio de Contrato/Cotización/Orden de Compra usa hoy un fragmento de UUID en vez de un
  correlativo real (`calcularFolioCotizacion()` sí lo hace bien, pero solo para el PDF de Solicitud).
  El nuevo folio de "Ficha Técnica del Evento" debe usar folio secuencial real desde el inicio —
  no repetir el patrón de UUID truncado.
- La cuenta bancaria de la empresa está hardcodeada en `ContratoPDF.tsx`/`plantilla.ts` (cláusula
  2.4) en vez de venir de `DatosEmpresa`/`configuracion_sitio`. No es parte de este trabajo, pero
  queda anotado por si se toca esa zona del archivo de todas formas.
