import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Folio tipo AAAAMM + secuencia dentro del mes (ej. 202606001) — la posición
 * del registro entre todos los creados el mismo mes en esa tabla, ordenados
 * por fecha de creación. No es un correlativo fiscal SII, es solo un folio
 * legible para el cliente. Mismo criterio para los 4 PDF del CRM.
 */
export async function calcularFolioSecuencial(
  supabase: SupabaseClient,
  tabla: string,
  creadaEn: string
): Promise<string> {
  const creada = new Date(creadaEn);
  const inicioMes = new Date(creada.getFullYear(), creada.getMonth(), 1).toISOString();

  const { count } = await supabase
    .from(tabla)
    .select("id", { count: "exact", head: true })
    .gte("created_at", inicioMes)
    .lte("created_at", creadaEn);

  const secuencia = String(count ?? 1).padStart(3, "0");
  const anio = creada.getFullYear();
  const mes = String(creada.getMonth() + 1).padStart(2, "0");
  return `${anio}${mes}${secuencia}`;
}
