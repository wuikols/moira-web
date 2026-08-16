import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/**
 * Cookie de sesión sin maxAge/expires: el navegador la trata como cookie de
 * sesión y la elimina al cerrarse por completo, obligando a reautenticar.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        maxAge: undefined,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignorado: setAll desde un Server Component (solo lectura)
          }
        },
      },
    }
  );
}

/**
 * Cliente con la service_role key, sin ningún manejo de cookies/sesión.
 *
 * A propósito NO usa createServerClient (@supabase/ssr): ese cliente lee la
 * sesión del usuario desde las cookies y, si existe una sesión activa, usa
 * el token de ESA sesión como Authorization en vez de actuar con la
 * service_role key — es decir, si quien llama a la API ya tiene una sesión
 * de administrador abierta en el navegador, las consultas se ejecutarían
 * con los permisos de ese usuario (sujetas a RLS) en lugar de con
 * privilegios totales, rompiendo justo lo que este cliente debe garantizar.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
