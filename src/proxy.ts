import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginPage = pathname === "/admin/login";
  const isRestablecerPage = pathname === "/admin/restablecer-contrasena";
  const isAuthCallback = pathname === "/admin/auth/callback";

  // Only intercept admin routes — everything else passes through immediately
  if (!isAdminRoute) {
    return NextResponse.next({ request });
  }

  // El callback de Google todavía no tiene sesión — la crea él mismo al
  // intercambiar su código por una sesión (exchangeCodeForSession), usando
  // la cookie del code_verifier de PKCE. Si este middleware llama a
  // getUser() antes, puede interferir con esa cookie y romper el login.
  if (isAuthCallback) {
    return NextResponse.next({ request });
  }

  // Sin configuración de Supabase no hay forma de autenticar a nadie:
  // se falla cerrado (bloquea) en vez de dejar pasar a todos.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let user = null;
  let activo = false;
  let debeCambiarPassword = false;

  if (supabaseUrl && supabaseAnonKey) {
    try {
      let response = NextResponse.next({ request });

      const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      });

      const { data } = await supabase.auth.getUser();
      user = data.user ?? null;

      if (user) {
        const { data: perfil } = await supabase
          .from("usuarios_crm")
          .select("activo, debe_cambiar_password")
          .eq("id", user.id)
          .maybeSingle();
        activo = perfil?.activo ?? false;
        debeCambiarPassword = perfil?.debe_cambiar_password ?? false;
      }
    } catch {
      // Error de auth — se trata como no autenticado, no se cae el proxy
    }
  }

  // Autenticado pero desactivado por el administrador → tratar como no
  // autenticado (no se cierra sesión aquí, solo se bloquea el acceso).
  const autenticadoYActivo = !!user && activo;

  // Not authenticated and trying to access protected admin route → login.
  // La pantalla de restablecer contraseña es una excepción: el enlace de
  // recuperación de Supabase llega con el token en el fragmento (#) de la
  // URL, que nunca llega al servidor — solo el JS del cliente puede leerlo
  // y crear la sesión, así que esta página debe cargar sin sesión previa.
  if (!isLoginPage && !isRestablecerPage && !autenticadoYActivo) {
    const loginUrl = new URL("/admin/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Already authenticated and on login page → go to CRM (salvo que deba
  // cambiar su contraseña primero, en cuyo caso va a esa pantalla)
  if (isLoginPage && autenticadoYActivo) {
    const destino = debeCambiarPassword ? "/admin/restablecer-contrasena" : "/admin/cotizaciones";
    return NextResponse.redirect(new URL(destino, request.url));
  }

  // Tiene contraseña temporal pendiente de cambiar → no puede usar el resto
  // del panel hasta que la actualice
  if (autenticadoYActivo && debeCambiarPassword && !isRestablecerPage) {
    return NextResponse.redirect(new URL("/admin/restablecer-contrasena", request.url));
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ["/admin/:path*"],
};
