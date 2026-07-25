-- =============================================
-- MOIRAS PRODUCCIONES — HISTORIAL DE MIGRACIONES
-- Cada bloque ya fue aplicado directamente en Supabase (moiras-producciones).
-- Este archivo queda como respaldo/documentación en el repo.
-- =============================================

-- ---------------------------------------------
-- Etapa D3 — Agenda y días bloqueados
-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS dias_bloqueados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha DATE NOT NULL UNIQUE,
  motivo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE dias_bloqueados ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios autenticados leen y escriben en dias_bloqueados"
  ON dias_bloqueados FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Publico lee dias_bloqueados"
  ON dias_bloqueados FOR SELECT
  TO anon
  USING (true);

-- ---------------------------------------------
-- Etapa D4 — Bodega (inventario mixto)
-- ---------------------------------------------

-- Catálogo de bodega
CREATE TABLE bodega_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  categoria TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('activo', 'consumible')),
  stock_total INTEGER NOT NULL DEFAULT 0 CHECK (stock_total >= 0),
  stock_minimo INTEGER NOT NULL DEFAULT 0 CHECK (stock_minimo >= 0),
  sku TEXT UNIQUE,
  foto_path TEXT,
  notas TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER bodega_items_updated_at
  BEFORE UPDATE ON bodega_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Bitácora inmutable de movimientos (solo INSERT + SELECT desde la app)
CREATE TABLE bodega_movimientos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bodega_item_id UUID NOT NULL REFERENCES bodega_items(id) ON DELETE RESTRICT,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'salida', 'ajuste', 'dano', 'perdida')),
  cantidad INTEGER NOT NULL CHECK (cantidad <> 0),
  motivo TEXT,
  proyecto_id UUID REFERENCES proyectos(id) ON DELETE SET NULL,
  oci_item_id UUID REFERENCES oci_items(id) ON DELETE SET NULL,
  usuario_id UUID REFERENCES usuarios_crm(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_bodega_movimientos_item ON bodega_movimientos(bodega_item_id);
CREATE INDEX idx_bodega_movimientos_proyecto ON bodega_movimientos(proyecto_id);

-- Vínculo desde la Ficha Técnica (oci_items) a un ítem real de bodega
ALTER TABLE oci_items
  ADD COLUMN bodega_item_id UUID REFERENCES bodega_items(id) ON DELETE SET NULL,
  ADD COLUMN fecha_retiro DATE,
  ADD COLUMN fecha_devolucion DATE,
  ADD COLUMN estado_devolucion TEXT CHECK (estado_devolucion IN ('pendiente', 'bueno', 'danado', 'perdido'));

CREATE INDEX idx_oci_items_bodega_item ON oci_items(bodega_item_id) WHERE bodega_item_id IS NOT NULL;

-- RLS
ALTER TABLE bodega_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE bodega_movimientos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bodega_items select" ON bodega_items FOR SELECT
  USING (has_permission('bodega', 'read'));
CREATE POLICY "bodega_items insert" ON bodega_items FOR INSERT
  WITH CHECK (has_permission('bodega', 'create'));
CREATE POLICY "bodega_items update" ON bodega_items FOR UPDATE
  USING (has_permission('bodega', 'edit')) WITH CHECK (has_permission('bodega', 'edit'));
CREATE POLICY "bodega_items delete" ON bodega_items FOR DELETE
  USING (has_permission('bodega', 'delete'));

CREATE POLICY "bodega_movimientos select" ON bodega_movimientos FOR SELECT
  USING (has_permission('bodega', 'read'));
CREATE POLICY "bodega_movimientos insert" ON bodega_movimientos FOR INSERT
  WITH CHECK (has_permission('bodega', 'edit'));

-- Permisos por rol: Producción gestiona bodega, Finanzas solo lectura
-- (mismo criterio que se usó para proveedores en la Fase 4)
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT r.id, 'bodega', a.accion
FROM roles r
CROSS JOIN (VALUES ('create'), ('edit'), ('read')) AS a(accion)
WHERE r.nombre = 'Producción';

INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT r.id, 'bodega', 'read'
FROM roles r
WHERE r.nombre = 'Finanzas';

-- ---------------------------------------------
-- Etapa D5 — Portafolio multimedia + slider administrable
-- ---------------------------------------------

-- Video en portafolio (link YouTube/Vimeo, sin costo de storage)
ALTER TABLE portafolio
  ADD COLUMN tipo_media TEXT NOT NULL DEFAULT 'imagen' CHECK (tipo_media IN ('imagen', 'video')),
  ADD COLUMN video_url TEXT;

-- Slider administrable del inicio
CREATE TABLE hero_slides (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  imagen_path TEXT NOT NULL,
  titulo TEXT NOT NULL,
  script TEXT,
  descripcion TEXT NOT NULL,
  flip BOOLEAN NOT NULL DEFAULT false,
  orden INTEGER NOT NULL DEFAULT 0,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER hero_slides_updated_at
  BEFORE UPDATE ON hero_slides
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE hero_slides ENABLE ROW LEVEL SECURITY;

-- Mismo permiso que portafolio: es el mismo tipo de contenido visual del sitio público
CREATE POLICY "Public read hero_slides activos" ON hero_slides FOR SELECT
  USING (activo = true);
CREATE POLICY "hero_slides select autenticado" ON hero_slides FOR SELECT
  TO authenticated USING (has_permission('portafolio', 'read'));
CREATE POLICY "hero_slides insert" ON hero_slides FOR INSERT
  WITH CHECK (has_permission('portafolio', 'create'));
CREATE POLICY "hero_slides update" ON hero_slides FOR UPDATE
  USING (has_permission('portafolio', 'edit')) WITH CHECK (has_permission('portafolio', 'edit'));
CREATE POLICY "hero_slides delete" ON hero_slides FOR DELETE
  USING (has_permission('portafolio', 'delete'));

-- ---------------------------------------------
-- Etapa D6 — Personal freelance
-- ---------------------------------------------

-- Catálogo de personal freelance
CREATE TABLE personal_freelance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nombre TEXT NOT NULL,
  rut TEXT,
  especialidad TEXT NOT NULL,
  email TEXT,
  telefono TEXT,
  direccion TEXT,
  tarifa_referencia NUMERIC,
  portfolio_url TEXT,
  banco TEXT,
  tipo_cuenta TEXT,
  numero_cuenta TEXT,
  notas TEXT,
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER personal_freelance_updated_at
  BEFORE UPDATE ON personal_freelance
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Documentos privados (contrato de prestación de servicios, certificado de antecedentes, etc.)
CREATE TABLE personal_freelance_documentos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  freelancer_id UUID NOT NULL REFERENCES personal_freelance(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('contrato_prestacion_servicios', 'certificado_antecedentes', 'otro')),
  archivo_path TEXT NOT NULL,
  fecha_emision DATE,
  fecha_vencimiento DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Asignación de un freelancer a un proyecto (evento)
CREATE TABLE proyecto_personal (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  proyecto_id UUID NOT NULL REFERENCES proyectos(id) ON DELETE CASCADE,
  freelancer_id UUID NOT NULL REFERENCES personal_freelance(id) ON DELETE RESTRICT,
  rol_en_evento TEXT NOT NULL,
  tarifa_acordada NUMERIC,
  estado_pago TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado_pago IN ('pendiente', 'pagado')),
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER proyecto_personal_updated_at
  BEFORE UPDATE ON proyecto_personal
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX idx_proyecto_personal_proyecto ON proyecto_personal(proyecto_id);
CREATE INDEX idx_proyecto_personal_freelancer ON proyecto_personal(freelancer_id);

-- Bucket privado para documentos de personal (igual que proveedor-documentos)
INSERT INTO storage.buckets (id, name, public) VALUES ('personal-documentos', 'personal-documentos', false);

-- RLS
ALTER TABLE personal_freelance ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_freelance_documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE proyecto_personal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "personal_freelance select" ON personal_freelance FOR SELECT
  USING (has_permission('personal', 'read'));
CREATE POLICY "personal_freelance insert" ON personal_freelance FOR INSERT
  WITH CHECK (has_permission('personal', 'create'));
CREATE POLICY "personal_freelance update" ON personal_freelance FOR UPDATE
  USING (has_permission('personal', 'edit')) WITH CHECK (has_permission('personal', 'edit'));
CREATE POLICY "personal_freelance delete" ON personal_freelance FOR DELETE
  USING (has_permission('personal', 'delete'));

CREATE POLICY "personal_freelance_documentos select" ON personal_freelance_documentos FOR SELECT
  USING (has_permission('personal', 'read'));
CREATE POLICY "personal_freelance_documentos insert" ON personal_freelance_documentos FOR INSERT
  WITH CHECK (has_permission('personal', 'edit'));
CREATE POLICY "personal_freelance_documentos delete" ON personal_freelance_documentos FOR DELETE
  USING (has_permission('personal', 'edit'));

CREATE POLICY "proyecto_personal select" ON proyecto_personal FOR SELECT
  USING (has_permission('personal', 'read') OR has_permission('proyectos', 'read'));
CREATE POLICY "proyecto_personal insert" ON proyecto_personal FOR INSERT
  WITH CHECK (has_permission('personal', 'edit') OR has_permission('proyectos', 'edit'));
CREATE POLICY "proyecto_personal update" ON proyecto_personal FOR UPDATE
  USING (has_permission('personal', 'edit') OR has_permission('proyectos', 'edit'))
  WITH CHECK (has_permission('personal', 'edit') OR has_permission('proyectos', 'edit'));
CREATE POLICY "proyecto_personal delete" ON proyecto_personal FOR DELETE
  USING (has_permission('personal', 'edit') OR has_permission('proyectos', 'edit'));

-- Storage: documentos de personal, mismo criterio que proveedor-documentos
CREATE POLICY "personal_documentos storage select" ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'personal-documentos' AND has_permission('personal', 'read'));
CREATE POLICY "personal_documentos storage insert" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'personal-documentos' AND has_permission('personal', 'edit'));
CREATE POLICY "personal_documentos storage delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'personal-documentos' AND has_permission('personal', 'edit'));

-- Permisos por rol: Producción gestiona personal freelance (los contrata), Finanzas solo lectura (seguimiento de pagos)
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT r.id, 'personal', a.accion
FROM roles r
CROSS JOIN (VALUES ('create'), ('edit'), ('read')) AS a(accion)
WHERE r.nombre = 'Producción';

INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT r.id, 'personal', 'read'
FROM roles r
WHERE r.nombre = 'Finanzas';

-- ---------------------------------------------
-- Etapa D8a — Roles y permisos (endurecer RLS + preparar leads:delete)
-- ---------------------------------------------

-- Endurecer RLS de roles y rol_permisos: solo es_admin puede escribir,
-- no cualquiera con 'usuarios:edit' (cierra una brecha real: esas policies
-- ya existían desde antes de esta etapa con ese criterio más permisivo).
CREATE OR REPLACE FUNCTION es_admin_actual()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select coalesce(
    (select r.es_admin
     from usuarios_crm u join roles r on r.id = u.rol_id
     where u.id = auth.uid() and u.activo = true),
    false
  );
$$;

DROP POLICY "roles write" ON roles;
CREATE POLICY "roles write" ON roles FOR ALL
  TO authenticated USING (es_admin_actual()) WITH CHECK (es_admin_actual());

DROP POLICY "rol_permisos write" ON rol_permisos;
CREATE POLICY "rol_permisos write" ON rol_permisos FOR ALL
  TO authenticated USING (es_admin_actual()) WITH CHECK (es_admin_actual());

-- Deja preparado (sin efecto hasta que exista UI) el permiso de eliminar
-- cotizaciones para Ventas, para cuando se construya D8b.
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT id, 'leads', 'delete' FROM roles WHERE nombre = 'Ventas'
ON CONFLICT (rol_id, recurso, accion) DO NOTHING;

-- ---------------------------------------------
-- Representante(s) legal(es) de la empresa (para Ajustes → Empresa y sitio
-- y la cláusula de comparecencia del Contrato)
-- ---------------------------------------------
ALTER TABLE configuracion_sitio
  ADD COLUMN representantes_legales jsonb NOT NULL DEFAULT '[]'::jsonb;

-- ---------------------------------------------
-- Comuna del usuario del CRM (para el selector Región > Provincia > Comuna
-- en Ajustes → Usuarios)
-- ---------------------------------------------
ALTER TABLE usuarios_crm ADD COLUMN comuna text;

-- ---------------------------------------------
-- RUT del usuario del CRM (Ajustes → Usuarios)
-- ---------------------------------------------
ALTER TABLE usuarios_crm ADD COLUMN rut text;

-- ---------------------------------------------
-- Marca de "no leído" en conversaciones de WhatsApp, para el globo indicador
-- en el sidebar del panel admin
-- ---------------------------------------------
ALTER TABLE whatsapp_conversaciones ADD COLUMN leido boolean NOT NULL DEFAULT true;

-- ---------------------------------------------
-- Representante legal del cliente (cuando es empresa), para la cláusula
-- de comparecencia del Contrato
-- ---------------------------------------------
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS representante text;

-- ---------------------------------------------
-- Elimina monto_cotizado de cotizaciones (Solicitud): campo legacy de
-- antes de que existiera el modulo formal de Cotizacion (propuestas),
-- redundante y causaba que el PDF de Solicitud mostrara precio real en
-- vez de "A confirmar". Sin datos reales en produccion al momento del cambio.
-- ---------------------------------------------
ALTER TABLE cotizaciones DROP COLUMN IF EXISTS monto_cotizado;

-- ---------------------------------------------
-- Horario del evento (hora de inicio y termino) en Solicitudes: se pide en
-- el Paso 2 del cotizador publico y se muestra en el PDF de Solicitud y en
-- el panel admin, para poder cobrar extra si el evento se extiende mas alla
-- de la hora de termino acordada.
-- ---------------------------------------------
ALTER TABLE cotizaciones ADD COLUMN IF NOT EXISTS hora_inicio time, ADD COLUMN IF NOT EXISTS hora_termino time;

-- ---------------------------------------------
-- Cuentas bancarias de la empresa (una o mas), para reemplazar el numero de
-- cuenta hardcodeado en el texto legal del Contrato (ContratoPDF.tsx y
-- plantilla.ts, clausula 2.4). Editable desde Ajustes -> Empresa y sitio.
-- ---------------------------------------------
ALTER TABLE configuracion_sitio ADD COLUMN IF NOT EXISTS cuentas_bancarias jsonb NOT NULL DEFAULT '[]'::jsonb;

-- ---------------------------------------------
-- Comuna en Proveedores (Ajustes -> auditoria de formularios): habilita el
-- selector en cascada Region -> Provincia -> Comuna, mismo criterio que
-- Clientes y Usuarios.
-- ---------------------------------------------
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS comuna text;

-- ---------------------------------------------
-- Comuna en Personal freelance (auditoria de formularios): habilita el
-- selector en cascada Region -> Provincia -> Comuna, mismo criterio que
-- Clientes, Usuarios y Proveedores.
-- ---------------------------------------------
ALTER TABLE personal_freelance ADD COLUMN IF NOT EXISTS comuna text;

-- ---------------------------------------------
-- Comuna de la empresa (Ajustes -> Empresa y sitio -> Datos de empresa):
-- habilita el selector en cascada Region -> Provincia -> Comuna en la
-- direccion de la propia productora, mismo criterio que Clientes,
-- Usuarios, Proveedores y Personal freelance.
-- ---------------------------------------------
ALTER TABLE configuracion_sitio ADD COLUMN IF NOT EXISTS comuna text;

-- ---------------------------------------------
-- Ficha Tecnica del Evento / Anexo A (Fase A) — anexo legal pre-firma con
-- items + notas tecnicas, distinto de la OCI operativa post-firma
-- (oci/oci_items, ahora rotulada "Ficha Tecnica Operativa (Bodega)" en la UI
-- para no confundirla). 1:1 con cotizacion_id porque se arma antes de que
-- exista fila en contratos (ver PLAN-ficha-tecnica-evento.md).
-- ---------------------------------------------
CREATE TABLE fichas_tecnicas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cotizacion_id UUID NOT NULL UNIQUE REFERENCES cotizaciones(id) ON DELETE CASCADE,
  propuesta_id UUID NOT NULL REFERENCES propuestas(id) ON DELETE RESTRICT,
  contrato_id UUID REFERENCES contratos(id) ON DELETE SET NULL,
  items_congelados_en TIMESTAMPTZ,
  notas_tecnicas TEXT,
  creado_por UUID REFERENCES usuarios_crm(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER fichas_tecnicas_updated_at
  BEFORE UPDATE ON fichas_tecnicas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE ficha_tecnica_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ficha_tecnica_id UUID NOT NULL REFERENCES fichas_tecnicas(id) ON DELETE CASCADE,
  descripcion TEXT NOT NULL,
  cantidad NUMERIC NOT NULL,
  precio_unitario NUMERIC NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE contratos ADD COLUMN ficha_tecnica_id UUID REFERENCES fichas_tecnicas(id);
ALTER TABLE oci ADD COLUMN ficha_tecnica_id UUID REFERENCES fichas_tecnicas(id);

ALTER TABLE fichas_tecnicas ENABLE ROW LEVEL SECURITY;
ALTER TABLE ficha_tecnica_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fichas_tecnicas select" ON fichas_tecnicas FOR SELECT
  USING (has_permission('ficha_tecnica', 'read'));
CREATE POLICY "fichas_tecnicas insert" ON fichas_tecnicas FOR INSERT
  WITH CHECK (has_permission('ficha_tecnica', 'create'));
CREATE POLICY "fichas_tecnicas update" ON fichas_tecnicas FOR UPDATE
  USING (has_permission('ficha_tecnica', 'edit')) WITH CHECK (has_permission('ficha_tecnica', 'edit'));

CREATE POLICY "ficha_tecnica_items select" ON ficha_tecnica_items FOR SELECT
  USING (has_permission('ficha_tecnica', 'read'));
CREATE POLICY "ficha_tecnica_items insert" ON ficha_tecnica_items FOR INSERT
  WITH CHECK (has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica_items update" ON ficha_tecnica_items FOR UPDATE
  USING (has_permission('ficha_tecnica', 'edit')) WITH CHECK (has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica_items delete" ON ficha_tecnica_items FOR DELETE
  USING (has_permission('ficha_tecnica', 'edit'));

-- Permisos por defecto (decision 8, mismo criterio que Bodega/Proveedores):
-- Producción arma/edita la Ficha Tecnica; Ventas y Finanzas solo la ven.
-- Administrador ya tiene acceso total via es_admin (bypass en has_permission).
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT id, 'ficha_tecnica', accion
FROM roles, unnest(ARRAY['read', 'create', 'edit']) AS accion
WHERE nombre = 'Producción'
UNION ALL
SELECT id, 'ficha_tecnica', 'read' FROM roles WHERE nombre IN ('Ventas', 'Finanzas');

-- Fase B: plano interactivo + fotos del lugar (PLAN-ficha-tecnica-evento.md secciones 2.1/2.3)

ALTER TABLE fichas_tecnicas
  ADD COLUMN ancho_salon_m NUMERIC(6,2),
  ADD COLUMN largo_salon_m NUMERIC(6,2),
  ADD COLUMN plano_elementos JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN plano_exportado_path TEXT,
  ADD COLUMN plano_actualizado_en TIMESTAMPTZ;

CREATE TABLE ficha_tecnica_fotos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ficha_tecnica_id UUID NOT NULL REFERENCES fichas_tecnicas(id) ON DELETE CASCADE,
  archivo_path TEXT NOT NULL,
  descripcion TEXT,
  orden INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE ficha_tecnica_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ficha_tecnica_fotos select" ON ficha_tecnica_fotos FOR SELECT
  USING (has_permission('ficha_tecnica', 'read'));
CREATE POLICY "ficha_tecnica_fotos insert" ON ficha_tecnica_fotos FOR INSERT
  WITH CHECK (has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica_fotos delete" ON ficha_tecnica_fotos FOR DELETE
  USING (has_permission('ficha_tecnica', 'edit'));

-- Bucket privado para plano exportado (PNG) + fotos del lugar
INSERT INTO storage.buckets (id, name, public) VALUES ('ficha-tecnica', 'ficha-tecnica', false);

CREATE POLICY "ficha_tecnica storage select" ON storage.objects FOR SELECT
  USING (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'read'));
CREATE POLICY "ficha_tecnica storage insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica storage update" ON storage.objects FOR UPDATE
  USING (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'edit'));
CREATE POLICY "ficha_tecnica storage delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'ficha-tecnica' AND has_permission('ficha_tecnica', 'edit'));

-- Fase 5c: notificación de lead nuevo por WhatsApp (docs/superpowers/plans/2026-07-18-whatsapp-notificacion-lead-nuevo.md)
-- Aplicado en producción el 2026-07-18.

ALTER TABLE configuracion_sitio
  ADD COLUMN IF NOT EXISTS whatsapp_numeros_notificacion TEXT[] NOT NULL DEFAULT '{}';

-- ---------------------------------------------
-- Fase 5b: agente de IA para WhatsApp (docs/superpowers/plans/2026-07-19-agente-ia-whatsapp.md)
-- Aplicado en producción el 2026-07-19.
-- ---------------------------------------------
ALTER TABLE whatsapp_conversaciones
  ADD COLUMN IF NOT EXISTS bot_datos_recopilados JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS bot_fallos_consecutivos INT NOT NULL DEFAULT 0;

-- ---------------------------------------------
-- Categorización de Proveedores: tipo, datos bancarios, ficha técnica de
-- locales. Diseñado vía /grill-me con el cliente antes de construir.
-- Aplicado en producción el 2026-07-23.
-- ---------------------------------------------

-- Tipo de proveedor (categorización fija + "otros"), nullable para no forzar
-- a categorizar de golpe los proveedores existentes.
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS tipo text
  CHECK (tipo IN (
    'locales', 'audiovisual', 'catering', 'decoracion',
    'registro_visual', 'entretenimiento', 'logistica',
    'seguridad', 'digital', 'otros'
  ));

-- Datos bancarios del proveedor, para pagos. Visibilidad restringida a
-- Administrador/Finanzas se resuelve a nivel de aplicación (select de
-- columnas), no en RLS — mismo criterio ya usado en el resto del CRM.
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS banco text;
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS tipo_cuenta text;
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS numero_cuenta text;
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS email_confirmacion_pago text;

-- Ficha técnica específica para proveedores tipo "locales" (venues).
CREATE TABLE IF NOT EXISTS proveedor_ficha_local (
  id uuid primary key default gen_random_uuid(),
  proveedor_id uuid not null unique references proveedores(id) on delete cascade,
  capacidad_aforo_banquete integer,
  capacidad_aforo_teatro integer,
  altura_libre_techo numeric,
  potencia_electrica_kva numeric,
  restricciones_decibeles numeric,
  plan_b_clima text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON proveedor_ficha_local
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE proveedor_ficha_local ENABLE ROW LEVEL SECURITY;

-- Mismo permiso "proveedores" que ya gobierna la tabla principal — es una
-- extensión de la ficha del proveedor, no un módulo nuevo.
CREATE POLICY "proveedor_ficha_local select" ON proveedor_ficha_local
  FOR SELECT USING (has_permission('proveedores', 'read'));
CREATE POLICY "proveedor_ficha_local insert" ON proveedor_ficha_local
  FOR INSERT WITH CHECK (has_permission('proveedores', 'create'));
CREATE POLICY "proveedor_ficha_local update" ON proveedor_ficha_local
  FOR UPDATE USING (has_permission('proveedores', 'edit')) WITH CHECK (has_permission('proveedores', 'edit'));
CREATE POLICY "proveedor_ficha_local delete" ON proveedor_ficha_local
  FOR DELETE USING (has_permission('proveedores', 'delete'));

-- Nuevo recurso granular para restringir los datos bancarios del proveedor
-- a Administrador (bypass automático via es_admin) y Finanzas y Contabilidad.
-- No se otorga a Producción y Operaciones pese a que gestionan proveedores.
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT id, 'proveedores_bancarios', accion
FROM roles, unnest(ARRAY['read', 'edit']) AS accion
WHERE nombre = 'Finanzas y Contabilidad'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------
-- Proveedores: sitio web + varios teléfonos de contacto (reemplaza el
-- teléfono único). Aplicado en producción el 2026-07-23.
-- ---------------------------------------------
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS sitio_web text;
ALTER TABLE proveedores ADD COLUMN IF NOT EXISTS telefonos text[] NOT NULL DEFAULT '{}';

-- Migra el teléfono único existente al arreglo nuevo antes de soltar la columna.
UPDATE proveedores
SET telefonos = ARRAY[telefono]
WHERE telefono IS NOT NULL AND telefono <> '' AND telefonos = '{}';

ALTER TABLE proveedores DROP COLUMN telefono;

-- ---------------------------------------------
-- Módulo de Pagos: registro de pagos de clientes, asignados en cascada
-- sobre los hitos del contrato. Diseñado vía /grill-me con el cliente.
-- Aplicado en producción el 2026-07-23.
-- ---------------------------------------------
CREATE TABLE pagos (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references contratos(id) on delete cascade,
  monto numeric not null check (monto > 0),
  fecha_pago date not null,
  medio_pago text not null check (medio_pago in (
    'transferencia', 'tarjeta_debito', 'tarjeta_credito', 'pos', 'link_pago', 'otro'
  )),
  referencia text,
  comprobante_path text,
  registrado_por uuid references usuarios_crm(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

CREATE INDEX idx_pagos_contrato ON pagos(contrato_id);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON pagos
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE pagos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pagos select" ON pagos FOR SELECT USING (has_permission('pagos', 'read'));
CREATE POLICY "pagos insert" ON pagos FOR INSERT WITH CHECK (has_permission('pagos', 'create'));
CREATE POLICY "pagos update" ON pagos FOR UPDATE
  USING (has_permission('pagos', 'edit')) WITH CHECK (has_permission('pagos', 'edit'));
CREATE POLICY "pagos delete" ON pagos FOR DELETE USING (has_permission('pagos', 'delete'));

-- Bucket privado para comprobantes de pago — mismo patrón que
-- proveedor-documentos / personal-documentos / ficha-tecnica.
INSERT INTO storage.buckets (id, name, public) VALUES ('pagos-comprobantes', 'pagos-comprobantes', false);

CREATE POLICY "pagos storage select" ON storage.objects FOR SELECT
  USING (bucket_id = 'pagos-comprobantes' AND has_permission('pagos', 'read'));
CREATE POLICY "pagos storage insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'pagos-comprobantes' AND has_permission('pagos', 'create'));
CREATE POLICY "pagos storage delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'pagos-comprobantes' AND has_permission('pagos', 'delete'));

-- Permisos por defecto: Administrador (bypass automático via es_admin) y
-- Finanzas y Contabilidad con ver/crear/editar (eliminar queda solo para
-- Administrador). Ajustable después desde Roles y Permisos.
INSERT INTO rol_permisos (rol_id, recurso, accion)
SELECT id, 'pagos', accion
FROM roles, unnest(ARRAY['read', 'create', 'edit']) AS accion
WHERE nombre = 'Finanzas y Contabilidad'
ON CONFLICT DO NOTHING;

-- ---------------------------------------------
-- Widgets del Dashboard — rol_dashboard_widgets / usuario_dashboard_widgets
-- Creadas junto con el commit 06cd542 (Dashboard con widgets movibles y
-- ocultables) pero nunca quedaron documentadas en este archivo. Se agregan
-- acá retroactivamente, ya con ancho/alto/pos_x/pos_y del layout libre
-- (Fase widgets con tamaño y posición, vía /grill-me).
-- ---------------------------------------------

CREATE TABLE IF NOT EXISTS rol_dashboard_widgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rol_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  widget_id TEXT NOT NULL,
  visible_default BOOLEAN NOT NULL DEFAULT true,
  orden_default INTEGER NOT NULL DEFAULT 0,
  ancho_default SMALLINT,
  alto_default SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (rol_id, widget_id)
);

ALTER TABLE rol_dashboard_widgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rol_dashboard_widgets select" ON rol_dashboard_widgets FOR SELECT
  USING (EXISTS (SELECT 1 FROM usuarios_crm u WHERE u.id = auth.uid() AND u.activo = true));
CREATE POLICY "rol_dashboard_widgets write" ON rol_dashboard_widgets FOR ALL
  USING (es_admin_actual()) WITH CHECK (es_admin_actual());

CREATE TABLE IF NOT EXISTS usuario_dashboard_widgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID NOT NULL REFERENCES usuarios_crm(id) ON DELETE CASCADE,
  widget_id TEXT NOT NULL,
  visible BOOLEAN NOT NULL DEFAULT true,
  orden INTEGER NOT NULL DEFAULT 0,
  ancho SMALLINT,
  alto SMALLINT,
  -- Posición del widget en la grilla libre de 12 columnas (react-grid-layout).
  -- NULL en cualquiera de las 4 = el usuario nunca personalizó este widget,
  -- se autoacomoda según orden (ver src/lib/dashboard/resolverWidgets.ts).
  pos_x SMALLINT,
  pos_y SMALLINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (usuario_id, widget_id)
);

ALTER TABLE usuario_dashboard_widgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "usuario_dashboard_widgets select" ON usuario_dashboard_widgets FOR SELECT
  USING (usuario_id = auth.uid() OR has_permission('usuarios', 'read'));
CREATE POLICY "usuario_dashboard_widgets write" ON usuario_dashboard_widgets FOR ALL
  USING (usuario_id = auth.uid() OR has_permission('usuarios', 'edit'))
  WITH CHECK (usuario_id = auth.uid() OR has_permission('usuarios', 'edit'));
