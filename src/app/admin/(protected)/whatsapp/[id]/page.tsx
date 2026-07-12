import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/whatsapp"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-foreground">
            {(conversacion as WhatsappConversacion).nombre_contacto ||
              (conversacion as WhatsappConversacion).telefono_cliente}
          </h1>
          <p className="text-sm text-muted-foreground">
            {(conversacion as WhatsappConversacion).telefono_cliente}
          </p>
        </div>
      </div>

      <WhatsappHilo
        conversacion={conversacion as WhatsappConversacion}
        mensajesIniciales={(mensajes ?? []) as WhatsappMensaje[]}
        plantillas={(plantillas ?? []) as WhatsappPlantilla[]}
        usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
      />
    </div>
  );
}
