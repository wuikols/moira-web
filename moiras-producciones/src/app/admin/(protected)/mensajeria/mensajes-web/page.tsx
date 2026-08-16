import { createClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import MensajeriaLayout from "@/components/admin/MensajeriaLayout";
import MensajesManager from "@/components/admin/MensajesManager";
import type { MensajeContacto, UsuarioCrmBasico } from "@/types";

export default async function MensajesWebPage() {
  const supabase = await createClient();

  const [{ data: mensajes }, { data: usuarios }, { count: mensajesNuevos }, { count: whatsappNoLeidos }, esAdmin] =
    await Promise.all([
      supabase
        .from("mensajes_contacto")
        .select("id, nombre, email, telefono, mensaje, estado, respondido_en, asignado_a, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("usuarios_crm")
        .select("id, username, nombre_completo")
        .eq("activo", true)
        .order("nombre_completo"),
      supabase.from("mensajes_contacto").select("id", { count: "exact", head: true }).eq("estado", "nuevo"),
      supabase.from("whatsapp_conversaciones").select("id", { count: "exact", head: true }).eq("leido", false),
      esUsuarioAdmin(),
    ]);

  return (
    <MensajeriaLayout
      activa="mensajes-web"
      badges={{ "mensajes-web": mensajesNuevos ?? 0, whatsapp: whatsappNoLeidos ?? 0 }}
    >
      <div className="h-full overflow-y-auto p-6 md:p-8">
        <MensajesManager
          mensajesIniciales={(mensajes ?? []) as MensajeContacto[]}
          usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
          esAdmin={esAdmin}
        />
      </div>
    </MensajeriaLayout>
  );
}
