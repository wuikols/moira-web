import { createBrowserClient } from "@supabase/ssr";

/**
 * Cookie de sesión sin maxAge/expires: el navegador la trata como cookie de
 * sesión y la elimina al cerrarse por completo, obligando a reautenticar.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        maxAge: undefined,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
    }
  );
}
