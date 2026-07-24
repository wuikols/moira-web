"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { WhatsappConversacion, WhatsappMensaje } from "@/types";

type ConversacionConUltimo = WhatsappConversacion & {
  ultimoMensaje?: Pick<WhatsappMensaje, "contenido" | "tipo" | "direccion" | "created_at">;
};

export default function WhatsappSidebarLista({
  conversaciones,
}: {
  conversaciones: ConversacionConUltimo[];
}) {
  const pathname = usePathname();

  return (
    <div className="flex-1 overflow-y-auto">
      {conversaciones.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground px-4">
          <MessageCircle className="h-8 w-8 mx-auto mb-3" />
          <p>Aún no hay conversaciones de WhatsApp.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {conversaciones.map((c) => {
            const activo = pathname === `/admin/mensajeria/whatsapp/${c.id}`;
            const ultimo = c.ultimoMensaje;
            const noLeido = !c.leido;
            return (
              <Link
                key={c.id}
                href={`/admin/mensajeria/whatsapp/${c.id}`}
                className={cn(
                  "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                  activo ? "bg-primary/10" : noLeido ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"
                )}
              >
                <div className="min-w-0">
                  <p
                    className={cn(
                      "truncate",
                      noLeido ? "font-bold text-foreground" : "font-medium text-foreground"
                    )}
                  >
                    {c.nombre_contacto || c.telefono_cliente}
                  </p>
                  <p className={cn("text-sm truncate", noLeido ? "text-foreground font-medium" : "text-muted-foreground")}>
                    {ultimo
                      ? ultimo.direccion === "saliente"
                        ? `Tú: ${ultimo.contenido ?? `[${ultimo.tipo}]`}`
                        : (ultimo.contenido ?? `[${ultimo.tipo}]`)
                      : "Sin mensajes"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(c.updated_at)}</span>
                  {noLeido && (
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-primary"
                      aria-label="No leído"
                    />
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
