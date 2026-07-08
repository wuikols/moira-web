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
