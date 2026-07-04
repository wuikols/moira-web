import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Callback de OAuth (Google). Supabase redirige acá con ?code=... tras el
 * login en Google; solo se otorga acceso si el correo ya tiene una cuenta
 * creada por el administrador en usuarios_crm — de lo contrario se cierra
 * la sesión recién creada y se rechaza, aunque la cuenta de Google sea
 * válida y del dominio corporativo.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const loginUrl = new URL("/admin/login", origin);

  if (!code) {
    loginUrl.searchParams.set("error", "google");
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    loginUrl.searchParams.set("error", "google");
    return NextResponse.redirect(loginUrl);
  }

  const { data: perfil } = await supabase
    .from("usuarios_crm")
    .select("activo")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!perfil?.activo) {
    await supabase.auth.signOut();
    loginUrl.searchParams.set("error", "no_autorizado");
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(new URL("/admin/cotizaciones", origin));
}
