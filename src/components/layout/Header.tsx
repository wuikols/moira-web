"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, ChevronDown, Camera } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { buttonVariants } from "@/components/ui/button";
import { SERVICIOS } from "@/config/servicios";
import { SERVICIO_ICON_MAP } from "@/config/servicio-icons";
import { cn, telefonoWhatsappCL } from "@/lib/utils";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/servicios", label: "Servicios", hasSubmenu: true },
  { href: "/portafolio", label: "Portafolio" },
  { href: "/contacto", label: "Contacto" },
];

const CTA_LABEL = "Cotizar mi evento";

export default function Header({ telefono }: { telefono?: string }) {
  const WA = telefonoWhatsappCL(telefono);
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border/60 bg-background/92 backdrop-blur-xl supports-backdrop-filter:bg-background/85">
      <div className="container-site">
        <nav className="flex items-center justify-between h-16 md:h-[72px]">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center"
            aria-label="Moiras Producciones, inicio"
          >
            <Logo priority className="h-16 md:h-[72px]" />
          </Link>

          {/* Desktop nav */}
          <ul className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) =>
              link.hasSubmenu ? (
                <li key={link.href} className="relative">
                  <button
                    className={cn(
                      "flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                      pathname.startsWith("/servicios")
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground"
                    )}
                    onMouseEnter={() => setServicesOpen(true)}
                    onMouseLeave={() => setServicesOpen(false)}
                    onClick={() => setServicesOpen((v) => !v)}
                    aria-expanded={servicesOpen}
                  >
                    {link.label}
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        servicesOpen && "rotate-180"
                      )}
                    />
                  </button>

                  <div
                    className={cn(
                      "absolute top-full left-1/2 -translate-x-1/2 w-[880px] max-w-[92vw] pt-3 transition-all duration-200",
                      servicesOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 -translate-y-1.5 pointer-events-none"
                    )}
                    onMouseEnter={() => setServicesOpen(true)}
                    onMouseLeave={() => setServicesOpen(false)}
                  >
                    <div className="rounded-xl border border-border bg-popover/95 backdrop-blur-xl shadow-2xl shadow-black/40 p-3 grid grid-cols-4 gap-1">
                      {SERVICIOS.map((s) => {
                        const Icon = SERVICIO_ICON_MAP[s.icono] ?? Camera;
                        return (
                          <Link
                            key={s.slug}
                            href={`/servicios/${s.slug}`}
                            className="flex items-start gap-3 p-3 rounded-lg hover:bg-foreground/5 transition-colors group/item"
                            onClick={() => setServicesOpen(false)}
                          >
                            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 shrink-0 mt-0.5">
                              <Icon className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0">
                              <span className="block text-sm font-semibold text-foreground group-hover/item:text-primary transition-colors line-clamp-2">
                                {s.titulo}
                              </span>
                              <span className="block text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                {s.descripcion_corta}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                      <Link
                        href="/servicios"
                        className="col-span-4 text-center text-xs font-semibold text-primary hover:underline py-2"
                        onClick={() => setServicesOpen(false)}
                      >
                        Ver todos los servicios
                      </Link>
                    </div>
                  </div>
                </li>
              ) : (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                      pathname === link.href
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            )}
          </ul>

          {/* CTA desktop */}
          <div className="hidden lg:flex items-center gap-3">
            <a
              href={`https://wa.me/${WA}?text=${encodeURIComponent("Hola! Me interesa saber más sobre sus servicios")}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Contactar por WhatsApp"
              className="group flex items-center justify-center text-foreground/70 transition-colors"
            >
              <WhatsAppIcon className="h-5 w-5 transition-colors group-hover:text-[#25D366]" />
            </a>
            <ThemeToggle />
            <Link href="/cotizar" className={cn(buttonVariants({ size: "sm" }), "px-5")}>
              {CTA_LABEL}
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle />
          <Sheet
            open={mobileOpen}
            onOpenChange={(open) => {
              setMobileOpen(open);
              if (!open) setMobileServicesOpen(false);
            }}
          >
            <SheetTrigger
              className="lg:hidden p-2 -mr-2 text-foreground/80 hover:text-foreground transition-colors"
              aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </SheetTrigger>
            <SheetContent side="right" className="w-80 pt-16 bg-card border-border">
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) =>
                  link.hasSubmenu ? (
                    <div key={link.href}>
                      <button
                        type="button"
                        className={cn(
                          "flex w-full items-center justify-between px-4 py-3 text-base font-medium rounded-lg transition-colors",
                          pathname.startsWith("/servicios")
                            ? "text-primary bg-primary/10"
                            : "text-foreground/80 hover:text-foreground hover:bg-foreground/5"
                        )}
                        onClick={() => setMobileServicesOpen((v) => !v)}
                        aria-expanded={mobileServicesOpen}
                      >
                        {link.label}
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-200",
                            mobileServicesOpen && "rotate-180"
                          )}
                        />
                      </button>
                      {mobileServicesOpen && (
                        <div className="ml-4 flex flex-col gap-0.5 mb-1">
                          {SERVICIOS.map((s) => (
                            <Link
                              key={s.slug}
                              href={`/servicios/${s.slug}`}
                              className="block px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors rounded-md"
                              onClick={() => setMobileOpen(false)}
                            >
                              {s.titulo}
                            </Link>
                          ))}
                          <Link
                            href="/servicios"
                            className="block px-4 py-2 text-sm font-semibold text-primary hover:underline rounded-md"
                            onClick={() => setMobileOpen(false)}
                          >
                            Ver todos los servicios
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={cn(
                        "block px-4 py-3 text-base font-medium rounded-lg transition-colors",
                        pathname === link.href || pathname.startsWith(link.href + "/")
                          ? "text-primary bg-primary/10"
                          : "text-foreground/80 hover:text-foreground hover:bg-foreground/5"
                      )}
                      onClick={() => setMobileOpen(false)}
                    >
                      {link.label}
                    </Link>
                  )
                )}

                <div className="mt-4 pt-4 border-t border-border flex flex-col gap-3">
                  <a
                    href={`https://wa.me/${WA}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-colors"
                  >
                    <WhatsAppIcon className="h-4 w-4 transition-colors group-hover:text-[#25D366]" />
                    Hablar por WhatsApp
                  </a>
                  <Link
                    href="/cotizar"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants(), "w-full justify-center")}
                  >
                    {CTA_LABEL}
                  </Link>
                </div>
              </nav>
            </SheetContent>
          </Sheet>
          </div>
        </nav>
      </div>
    </header>
  );
}
