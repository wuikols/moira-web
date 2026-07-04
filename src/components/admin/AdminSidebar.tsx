"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  ImageIcon,
  LogOut,
  ExternalLink,
  Users,
  Mail,
  Settings,
  ChevronDown,
} from "lucide-react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const NAV_PRINCIPAL: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  recurso: "leads" | null;
}[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, recurso: null },
  { href: "/admin/cotizaciones", label: "Cotizaciones", icon: FileText, recurso: "leads" },
  { href: "/admin/mensajes", label: "Mensajes", icon: Mail, recurso: "leads" },
];

const NAV_AJUSTES = [
  { href: "/admin/portafolio", label: "Portafolio", icon: ImageIcon },
  { href: "/admin/configuracion/usuarios", label: "Usuarios", icon: Users },
];

interface Props {
  permisos: { leads: boolean };
  esAdmin: boolean;
}

export default function AdminSidebar({ permisos, esAdmin }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const ajustesActivos = NAV_AJUSTES.some((item) => pathname.startsWith(item.href));
  const [ajustesAbierto, setAjustesAbierto] = useState(ajustesActivos);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
  }

  const navVisible = NAV_PRINCIPAL.filter(
    (item) => item.recurso === null || permisos[item.recurso]
  );

  return (
    <aside className="hidden md:flex flex-col w-56 min-h-[100dvh] bg-[#0B0B0D] text-[#F8F9FA] shrink-0">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/10">
        <Link href="/admin" className="flex items-center leading-none">
          <Image
            src="/images/MoirasProducciones-logoLetraBlanca.svg"
            alt="Moiras Producciones"
            width={1460}
            height={639}
            className="h-16 w-auto"
          />
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        <span className="px-3 pb-2 text-[10px] font-semibold tracking-[0.2em] text-primary uppercase">
          Admin
        </span>
        {navVisible.map(({ href, label, icon: Icon, exact }) => {
          const isActive = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/20 text-primary"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}

        {esAdmin && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setAjustesAbierto((v) => !v)}
              className={cn(
                "flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                ajustesActivos
                  ? "text-primary"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              )}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">Ajustes</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200",
                  ajustesAbierto && "rotate-180"
                )}
              />
            </button>

            {ajustesAbierto && (
              <div className="mt-1 ml-4 flex flex-col gap-0.5 border-l border-white/10 pl-3">
                {NAV_AJUSTES.map(({ href, label, icon: Icon }) => {
                  const isActive = pathname.startsWith(href);
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={cn(
                        "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary/20 text-primary"
                          : "text-white/50 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/10 flex flex-col gap-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-white/70 transition-colors"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          Ver sitio
        </Link>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/40 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
