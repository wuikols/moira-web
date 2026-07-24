import { createClient } from "@/lib/supabase/server";
import RealtimeRefresher from "@/components/admin/RealtimeRefresher";
import MensajeriaLayout from "@/components/admin/MensajeriaLayout";
import WhatsappSidebarLista from "@/components/admin/WhatsappSidebarLista";
import WhatsappBotGlobalToggle from "@/components/admin/WhatsappBotGlobalToggle";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConMensajes = WhatsappConversacion & {
  whatsapp_mensajes: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">[];
};

export default async function MensajeriaWhatsappLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();

  const [{ data }, { count: mensajesNuevos }] = await Promise.all([
    supabase
      .from("whatsapp_conversaciones")
      .select("*, whatsapp_mensajes(contenido, tipo, direccion, created_at)")
      .order("updated_at", { ascending: false }),
    supabase.from("mensajes_contacto").select("id", { count: "exact", head: true }).eq("estado", "nuevo"),
  ]);

  const conversaciones = ((data ?? []) as ConversacionConMensajes[]).map((c) => {
    const { whatsapp_mensajes, ...resto } = c;
    const ultimoMensaje = [...whatsapp_mensajes].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0];
    return { ...resto, ultimoMensaje };
  });

  const whatsappNoLeidos = conversaciones.filter((c) => !c.leido).length;
  const configSitio = await getConfiguracionSitio();

  return (
    <MensajeriaLayout
      activa="whatsapp"
      badges={{ "mensajes-web": mensajesNuevos ?? 0, whatsapp: whatsappNoLeidos }}
    >
      <RealtimeRefresher tables={["whatsapp_conversaciones", "whatsapp_mensajes"]} />
      {/* h-full: el alto ya lo fija MensajeriaLayout (h-[calc(100vh-4rem)] menos
          la barra de pestañas de h-12) — este componente solo divide ese
          espacio en dos columnas, sin recalcular viewport otra vez. */}
      <div className="flex h-full">
        <div className="w-80 shrink-0 border-r border-border bg-card flex flex-col h-full">
          <div className="p-4 border-b border-border flex items-center justify-between gap-2">
            <h2 className="font-heading font-bold text-foreground">Chats Moiras</h2>
            <WhatsappBotGlobalToggle pausadoInicial={configSitio?.bot_pausado_global ?? false} />
          </div>
          <WhatsappSidebarLista conversaciones={conversaciones} />
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </MensajeriaLayout>
  );
}
