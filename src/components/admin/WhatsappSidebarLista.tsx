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
    <div className="w-80 shrink-0 border-r border-border bg-card overflow-y-auto h-full">
      {conversaciones.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground px-4">
          <MessageCircle className="h-8 w-8 mx-auto mb-3" />
          <p>Aún no hay conversaciones de WhatsApp.</p>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {conversaciones.map((c) => {
            const activo = pathname === `/admin/whatsapp/${c.id}`;
            const ultimo = c.ultimoMensaje;
            return (
              <Link
                key={c.id}
                href={`/admin/whatsapp/${c.id}`}
                className={cn(
                  "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                  activo ? "bg-primary/10" : "hover:bg-muted/50"
                )}
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate flex items-center gap-2">
                    {c.nombre_contacto || c.telefono_cliente}
                    {!c.leido && (
                      <span className="h-2 w-2 rounded-full bg-primary shrink-0" aria-label="No leído" />
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground truncate">
                    {ultimo
                      ? ultimo.direccion === "saliente"
                        ? `Tú: ${ultimo.contenido ?? `[${ultimo.tipo}]`}`
                        : (ultimo.contenido ?? `[${ultimo.tipo}]`)
                      : "Sin mensajes"}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
                  {formatDate(c.updated_at)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
