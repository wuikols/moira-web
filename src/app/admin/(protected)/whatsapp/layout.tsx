import { createClient } from "@/lib/supabase/server";
import RealtimeRefresher from "@/components/admin/RealtimeRefresher";
import WhatsappSidebarLista from "@/components/admin/WhatsappSidebarLista";
import WhatsappBotGlobalToggle from "@/components/admin/WhatsappBotGlobalToggle";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConMensajes = WhatsappConversacion & {
  whatsapp_mensajes: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">[];
};

export default async function WhatsappLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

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

  const configSitio = await getConfiguracionSitio();

  return (
    <>
      <RealtimeRefresher tables={["whatsapp_conversaciones", "whatsapp_mensajes"]} />
      <div className="flex h-[calc(100vh-4rem)] -m-6 md:-m-8">
        <div className="w-80 shrink-0 border-r border-border bg-card flex flex-col h-full">
          <div className="p-4 border-b border-border flex items-center justify-between gap-2">
            <h2 className="font-heading font-bold text-foreground">Chats Moiras</h2>
            <WhatsappBotGlobalToggle pausadoInicial={configSitio?.bot_pausado_global ?? false} />
          </div>
          <WhatsappSidebarLista conversaciones={conversaciones} />
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </>
  );
}
