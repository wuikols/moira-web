"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";

const ERROR_GENERICO = "Usuario o contraseña incorrectos.";

export async function loginConUsername(
  username: string,
  password: string
): Promise<{ error: string | null }> {
  const usernameNormalizado = username.trim().toLowerCase();
  if (!usernameNormalizado || !password) {
    return { error: ERROR_GENERICO };
  }

  const admin = await createAdminClient();
  const { data: usuario } = await admin
    .from("usuarios_crm")
    .select("email, activo")
    .ilike("username", usernameNormalizado)
    .maybeSingle();

  if (!usuario || !usuario.activo) {
    return { error: ERROR_GENERICO };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: usuario.email,
    password,
  });

  if (error) {
    return { error: ERROR_GENERICO };
  }

  return { error: null };
}

export async function recuperarPasswordPorUsername(
  username: string,
  origin: string
): Promise<void> {
  const usernameNormalizado = username.trim().toLowerCase();
  if (!usernameNormalizado) return;

  const admin = await createAdminClient();
  const { data: usuario } = await admin
    .from("usuarios_crm")
    .select("email, activo")
    .ilike("username", usernameNormalizado)
    .maybeSingle();

  // Siempre respondemos igual (arriba, en la UI) exista o no el usuario,
  // para no revelar qué nombres de usuario están registrados.
  if (!usuario || !usuario.activo) return;

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(usuario.email, {
    redirectTo: `${origin}/admin/restablecer-contrasena`,
  });
}
