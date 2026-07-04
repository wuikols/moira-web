import { createClient } from "@/lib/supabase/server";
import MensajesManager from "@/components/admin/MensajesManager";
import type { MensajeContacto, UsuarioCrmBasico } from "@/types";

export default async function MensajesPage() {
  const supabase = await createClient();

  const [{ data: mensajes }, { data: usuarios }] = await Promise.all([
    supabase
      .from("mensajes_contacto")
      .select("id, nombre, email, telefono, mensaje, estado, respondido_en, asignado_a, created_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("usuarios_crm")
      .select("id, username, nombre_completo")
      .eq("activo", true)
      .order("nombre_completo"),
  ]);

  return (
    <MensajesManager
      mensajesIniciales={(mensajes ?? []) as MensajeContacto[]}
      usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
    />
  );
}
