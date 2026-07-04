import type { SupabaseClient } from "@supabase/supabase-js";

const VENTANA_MINUTOS = 15;
const MAX_ENVIOS = 3;

/**
 * Cuenta envíos recientes de la misma IP en la tabla `actividades` para
 * frenar spam automatizado. Si no hay IP disponible o la consulta falla,
 * no bloquea (fail-open) — es una capa extra, no la única defensa.
 */
export async function excedeLimiteEnvios(
  admin: SupabaseClient,
  ip: string | null,
  tipos: string[]
): Promise<boolean> {
  if (!ip) return false;

  const desde = new Date(Date.now() - VENTANA_MINUTOS * 60 * 1000).toISOString();

  const { count, error } = await admin
    .from("actividades")
    .select("id", { count: "exact", head: true })
    .eq("ip", ip)
    .in("tipo", tipos)
    .gte("created_at", desde);

  if (error) {
    console.error("Error verificando rate limit:", error);
    return false;
  }

  return (count ?? 0) >= MAX_ENVIOS;
}
