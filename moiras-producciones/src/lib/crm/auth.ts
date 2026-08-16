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

/**
 * Chequeo de administrador puro (es_admin=true), sin pasar por has_permission()
 * ni rol_permisos. Usado exclusivamente para la pantalla de Roles y Permisos:
 * si esa pantalla se protegiera con un permiso de rol_permisos como cualquier
 * otro recurso, un rol con ese permiso podría auto-otorgarse más permisos
 * editando su propia matriz — por eso queda fuera del sistema normal.
 */
export async function requireAdmin(): Promise<PermissionCheck> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, status: 401 };
  }

  const { data: perfil } = await supabase
    .from("usuarios_crm")
    .select("rol:roles(es_admin)")
    .eq("id", user.id)
    .maybeSingle();

  const esAdmin = !!(perfil?.rol as { es_admin?: boolean } | null)?.es_admin;

  if (!esAdmin) {
    return { ok: false, status: 403 };
  }

  return { ok: true, userId: user.id };
}

/**
 * Igual que requireAdmin() pero para Server Components que solo necesitan
 * decidir si renderizan un control (ej. botón "Eliminar"), no para proteger
 * una ruta — nunca lanza, siempre devuelve boolean.
 */
export async function esUsuarioAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: perfil } = await supabase
    .from("usuarios_crm")
    .select("rol:roles(es_admin)")
    .eq("id", user.id)
    .maybeSingle();

  return !!(perfil?.rol as { es_admin?: boolean } | null)?.es_admin;
}

/**
 * Igual que requirePermission() pero para Server Components que solo
 * necesitan decidir si renderizan algo (ej. campos bancarios de un
 * proveedor) — nunca lanza, siempre devuelve boolean.
 */
export async function tienePermiso(recurso: RecursoCrm, accion: AccionCrm): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const { data: permitido } = await supabase.rpc("has_permission", {
    p_recurso: recurso,
    p_accion: accion,
  });

  return !!permitido;
}

export function generarPasswordTemporal(): string {
  const alfabeto =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(14);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
}
