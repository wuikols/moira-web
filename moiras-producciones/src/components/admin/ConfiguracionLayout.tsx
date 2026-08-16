"use client";

import Link from "next/link";
import { CONFIGURACION_TABS, type ConfiguracionTab } from "@/config/configuracion-tabs";
import { cn } from "@/lib/utils";

interface Props {
  activa: ConfiguracionTab["clave"];
  esAdmin: boolean;
  children: React.ReactNode;
}

export default function ConfiguracionLayout({ activa, esAdmin, children }: Props) {
  const tabs = CONFIGURACION_TABS.filter((t) => !t.soloAdmin || esAdmin);

  return (
    <div className="flex flex-col md:flex-row gap-8 w-full">
      <aside className="w-full md:w-64 shrink-0">
        <nav className="flex flex-col space-y-1">
          {tabs.map((tab) => (
            <Link
              key={tab.clave}
              href={tab.href}
              className={cn(
                "flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors",
                activa === tab.clave
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <tab.icon className="h-5 w-5" />
              {tab.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 min-w-0">
        {children}
      </main>
    </div>
  );
}
