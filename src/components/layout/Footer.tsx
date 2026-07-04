import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { SERVICIOS } from "@/config/servicios";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Logo from "./Logo";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";

const WA = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "56912345678";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container-site py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Marca */}
          <div className="md:col-span-4">
            <Logo className="h-20 md:h-24" />
            <p className="text-sm leading-relaxed text-muted-foreground max-w-xs mt-4">
              Producción integral de bodas, graduaciones y eventos corporativos
              en Chile. Tejemos cada detalle para que solo tengas que
              disfrutar.
            </p>
            <div className="flex items-center gap-4 mt-6">
              <a
                href="https://instagram.com/moirasproducciones"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>
              <a
                href="https://facebook.com/moirasproducciones"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Servicios */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Servicios
            </h3>
            <ul className="flex flex-col gap-2.5">
              {SERVICIOS.slice(0, 5).map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/servicios/${s.slug}`}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {s.titulo}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/servicios"
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Ver todos los servicios
                </Link>
              </li>
            </ul>
          </div>

          {/* Información Legal */}
          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Información Legal
            </h3>
            <ul className="flex flex-col gap-2.5">
              <li>
                <Link
                  href="/legal/terminos-y-condiciones"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacidad"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Política de privacidad
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/cookies"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  Política de cookies
                </Link>
              </li>
            </ul>
          </div>

          {/* Contacto */}
          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-foreground mb-4">
              Contacto
            </h3>
            <ul className="flex flex-col gap-3">
              <li>
                <a
                  href={`https://wa.me/${WA}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 transition-colors group-hover:text-[#25D366]" />
                  <span>+56 9 1234 5678</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:ventas@moirasproducciones.cl"
                  className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>ventas@moirasproducciones.cl</span>
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>Santiago, Chile</span>
              </li>
            </ul>

            <Link
              href="/cotizar"
              className={cn(buttonVariants({ size: "sm" }), "mt-6")}
            >
              Cotizar mi evento
            </Link>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-border flex flex-col gap-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <p>© {new Date().getFullYear()} Moiras Producciones. Todos los derechos reservados.</p>
            <div className="flex gap-5">
              <Link href="/nosotros" className="hover:text-foreground transition-colors">
                Nosotros
              </Link>
              <Link href="/contacto" className="hover:text-foreground transition-colors">
                Contacto
              </Link>
              <a
                href="/admin/login"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-foreground transition-colors"
              >
                Acceso Colaborador
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
