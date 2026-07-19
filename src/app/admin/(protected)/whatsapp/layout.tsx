import { createClient } from "@/lib/supabase/server";
import RealtimeRefresher from "@/components/admin/RealtimeRefresher";
import WhatsappSidebarLista from "@/components/admin/WhatsappSidebarLista";
import WhatsappNotificador from "@/components/admin/WhatsappNotificador";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConMensajes = WhatsappConversacion & {
  whatsapp_mensajes: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">[];
};

export default async function WhatsappLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("whatsapp_conversaciones")
    .select("*, whatsapp_mensajes(contenido, tipo, direccion, created_at)")
    .order("updated_at", { ascending: false });

  const conversaciones = ((data ?? []) as ConversacionConMensajes[]).map((c) => {
    const { whatsapp_mensajes, ...resto } = c;
    const ultimoMensaje = [...whatsapp_mensajes].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    return { ...resto, ultimoMensaje };
  });

  return (
    <>
      <RealtimeRefresher tables={["whatsapp_conversaciones", "whatsapp_mensajes"]} />
      {user && (
        <WhatsappNotificador
          conversaciones={conversaciones.map((c) => ({
            id: c.id,
            asignado_a: c.asignado_a,
            nombre_contacto: c.nombre_contacto,
            telefono_cliente: c.telefono_cliente,
          }))}
          currentUserId={user.id}
        />
      )}
      <div className="flex h-[calc(100vh-4rem)] -m-6 md:-m-8">
        <WhatsappSidebarLista conversaciones={conversaciones} />
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </>
  );
}
