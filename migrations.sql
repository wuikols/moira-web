-- =============================================
-- MOIRAS PRODUCCIONES — AGENDA Y DIAS BLOQUEADOS
-- Ejecutar en Supabase SQL Editor para habilitar la Etapa D3
-- =============================================

CREATE TABLE IF NOT EXISTS dias_bloqueados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha DATE NOT NULL UNIQUE,
  motivo TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Habilitar RLS (Row Level Security)
ALTER TABLE dias_bloqueados ENABLE ROW LEVEL SECURITY;

-- Políticas de Seguridad RLS
-- 1. Admins y personal autenticado del CRM pueden ver y gestionar los días bloqueados
CREATE POLICY "Usuarios autenticados leen y escriben en dias_bloqueados"
  ON dias_bloqueados FOR ALL
  TO authenticated
  USING (true) WITH CHECK (true);

-- 2. El público (cotizador) puede ver los días bloqueados para evitar seleccionarlos
CREATE POLICY "Público lee dias_bloqueados"
  ON dias_bloqueados FOR SELECT
  TO anon
  USING (true);
