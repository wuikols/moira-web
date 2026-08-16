"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { MENSAJERIA_TABS, type MensajeriaClave } from "@/config/mensajeria-tabs";

/**
 * Altura fija de la barra de pestañas (h-12 = 3rem) — el contenido de cada
 * pestaña (ej. WhatsappLayout) calcula su propio alto restando esta misma
 * medida más el header del panel (HEADER_ALTO_PX en config/layout.ts), así
 * que si esto cambia hay que actualizar ambos lados.
 */
export default function MensajeriaLayout({
  activa,
  badges,
  children,
}: {
  activa: MensajeriaClave;
  badges?: Partial<Record<MensajeriaClave, number>>;
  children: React.ReactNode;
}) {
  return (
    <div className="-m-6 md:-m-8 flex flex-col h-[calc(100vh-4rem)]">
      <div className="shrink-0 h-12 flex items-center gap-1 border-b border-border bg-card px-6 md:px-8 overflow-x-auto">
        {MENSAJERIA_TABS.map((tab) => {
          const cantidad = badges?.[tab.clave] ?? 0;

          if (tab.disabled) {
            return (
              <span
                key={tab.clave}
                aria-disabled="true"
                title="Próximamente"
                className="flex items-center gap-2 px-4 h-12 text-sm font-medium text-muted-foreground/40 cursor-not-allowed select-none whitespace-nowrap border-b-2 border-transparent"
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </span>
            );
          }

          const isActive = activa === tab.clave;
          return (
            <Link
              key={tab.clave}
              href={tab.href}
              className={cn(
                "flex items-center gap-2 px-4 h-12 text-sm font-medium border-b-2 whitespace-nowrap transition-colors",
                isActive
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {cantidad > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                  {cantidad > 99 ? "99+" : cantidad}
                </span>
              )}
            </Link>
          );
        })}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
