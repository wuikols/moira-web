import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import WhatsappHilo from "@/components/admin/WhatsappHilo";
import type { WhatsappConversacion, WhatsappMensaje, WhatsappPlantilla, UsuarioCrmBasico } from "@/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `WhatsApp ${id.slice(0, 8)} | Admin` };
}

export const revalidate = 0;

export default async function WhatsappConversacionPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: conversacion, error } = await supabase
    .from("whatsapp_conversaciones")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !conversacion) notFound();

  const esAdmin = await esUsuarioAdmin();

  if (!(conversacion as WhatsappConversacion).leido) {
    await supabase.from("whatsapp_conversaciones").update({ leido: true }).eq("id", id);
  }

  const { data: mensajes } = await supabase
    .from("whatsapp_mensajes")
    .select("*")
    .eq("conversacion_id", id)
    .order("created_at", { ascending: true });

  const { data: plantillas } = await supabase
    .from("whatsapp_plantillas")
    .select("*")
    .eq("estado_aprobacion", "aprobada")
    .order("nombre");

  const { data: usuarios } = await supabase
    .from("usuarios_crm")
    .select("id, username, nombre_completo")
    .eq("activo", true)
    .order("nombre_completo");

  const admin = createAdminClient();
  const mensajesConMedia = await Promise.all(
    ((mensajes ?? []) as WhatsappMensaje[]).map(async (m) => {
      if (!m.media_path) return m;
      const { data } = await admin.storage.from("whatsapp-media").createSignedUrl(m.media_path, 3600);
      return { ...m, mediaUrl: data?.signedUrl };
    })
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {(conversacion as WhatsappConversacion).nombre_contacto ||
              (conversacion as WhatsappConversacion).telefono_cliente}
          </h1>
          <p className="text-sm text-muted-foreground">
            {(conversacion as WhatsappConversacion).telefono_cliente}
          </p>
        </div>
        {esAdmin && (
          <Link
            href="/admin/configuracion/whatsapp"
            className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            Plantillas
          </Link>
        )}
      </div>

      <WhatsappHilo
        conversacion={conversacion as WhatsappConversacion}
        mensajesIniciales={mensajesConMedia}
        plantillas={(plantillas ?? []) as WhatsappPlantilla[]}
        usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
      />
    </div>
  );
}
