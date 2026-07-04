import { createClient } from "@/lib/supabase/server";
import type { AccionCrm, RecursoCrm } from "@/types";

type PermissionCheck =
  | { ok: true; userId: string }
  | { ok: false; status: 401 | 403 };

/**
 * Chequeo de permiso server-side. Necesario en rutas que usan el cliente
 * admin (service role) para operaciones que RLS no puede cubrir (ej. crear
 * usuarios en auth.users) — el service role ignora RLS por completo, así
 * que el permiso hay que validarlo explícitamente acá.
 */
export async function requirePermission(
  recurso: RecursoCrm,
  accion: AccionCrm
): Promise<PermissionCheck> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, status: 401 };
  }

  const { data: permitido } = await supabase.rpc("has_permission", {
    p_recurso: recurso,
    p_accion: accion,
  });

  if (!permitido) {
    return { ok: false, status: 403 };
  }

  return { ok: true, userId: user.id };
}

export function generarPasswordTemporal(): string {
  const alfabeto =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
}
