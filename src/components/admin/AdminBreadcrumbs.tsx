"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

const LABELS: Record<string, string> = {
  admin: "Dashboard",
  cotizaciones: "Solicitudes",
  clientes: "Clientes",
  mensajes: "Mensajes",
  mensajeria: "Mensajería",
  "mensajes-web": "Mensajes web",
  whatsapp: "WhatsApp",
  messenger: "Messenger",
  instagram: "Instagram",
  proyectos: "Proyectos",
  proveedores: "Proveedores",
  portafolio: "Portafolio",
  configuracion: "Ajustes",
  usuarios: "Usuarios",
  sitio: "Empresa y sitio",
  plantillas: "Plantillas",
  nuevo: "Nuevo",
};

const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function AdminBreadcrumbs() {
  const pathname = usePathname();
  const segmentos = pathname.split("/").filter(Boolean);

  // "configuracion" sola no es una página navegable — se salta como crumb con link
  const crumbs = segmentos.map((seg, i) => ({
    label: ES_UUID.test(seg) ? seg.slice(0, 8) : (LABELS[seg] ?? seg),
    href: "/" + segmentos.slice(0, i + 1).join("/"),
    esLink: i < segmentos.length - 1 && seg !== "configuracion",
  }));

  if (crumbs.length <= 1) {
    return <span className="text-sm font-semibold text-foreground">Dashboard</span>;
  }

  return (
    <nav aria-label="Ruta de navegación" className="hidden md:flex items-center gap-1.5 min-w-0">
      {crumbs.map((crumb, i) => (
        <span key={crumb.href} className="flex items-center gap-1.5 min-w-0">
          {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />}
          {crumb.esLink ? (
            <Link
              href={crumb.href}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors truncate"
            >
              {crumb.label}
            </Link>
          ) : (
            <span
              className={
                i === crumbs.length - 1
                  ? "text-sm font-semibold text-foreground truncate"
                  : "text-sm text-muted-foreground truncate"
              }
            >
              {crumb.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
