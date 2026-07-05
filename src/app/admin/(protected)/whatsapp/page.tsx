import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

export const metadata: Metadata = { title: "WhatsApp | Admin" };
export const revalidate = 0;

export default async function WhatsappPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("whatsapp_conversaciones")
    .select("*, whatsapp_mensajes(contenido, tipo, direccion, created_at)")
    .order("updated_at", { ascending: false });

  const conversaciones = (data ?? []) as (WhatsappConversacion & {
    whatsapp_mensajes: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">[];
  })[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">WhatsApp</h1>
        <Link
          href="/admin/whatsapp/plantillas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          <Settings className="h-4 w-4" />
          Plantillas
        </Link>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        {conversaciones.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <MessageCircle className="h-8 w-8 mx-auto mb-3" />
            <p>Aún no hay conversaciones de WhatsApp.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {conversaciones.map((c) => {
              const ultimo = [...c.whatsapp_mensajes].sort(
                (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              )[0];
              return (
                <Link
                  key={c.id}
                  href={`/admin/whatsapp/${c.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {c.nombre_contacto || c.telefono_cliente}
                    </p>
                    <p className="text-sm text-muted-foreground truncate max-w-md">
                      {ultimo
                        ? ultimo.direccion === "saliente"
                          ? `Tú: ${ultimo.contenido ?? `[${ultimo.tipo}]`}`
                          : (ultimo.contenido ?? `[${ultimo.tipo}]`)
                        : "Sin mensajes"}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                    {formatDate(c.updated_at)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
