import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { SERVICIOS } from "@/config/servicios";
import { buttonVariants } from "@/components/ui/button";
import { cn, telefonoWhatsappCL } from "@/lib/utils";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import Logo from "./Logo";
import WhatsAppIcon from "@/components/icons/WhatsAppIcon";
import SocialIcon from "@/components/icons/SocialIcon";
import type { RedesSociales } from "@/types";

const ORDEN_REDES: (keyof RedesSociales)[] = [
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "linkedin",
];

const SOCIAL_HOVER_CLASSES: Record<keyof RedesSociales, string> = {
  instagram: "hover-instagram",
  facebook: "hover-facebook",
  tiktok: "hover-tiktok",
  youtube: "hover-youtube",
  linkedin: "hover-linkedin",
};

export default async function Footer() {
  const config = await getConfiguracionSitio();
  const redes = ORDEN_REDES.filter((r) => config?.redes_sociales?.[r]);
  const WA = telefonoWhatsappCL(config?.telefono);
  const telefono = config?.telefono ?? "+56 9 1234 5678";
  const email = config?.email_contacto ?? "ventas@moirasproducciones.cl";
  const direccion = config?.direccion
    ? [config.direccion, config.comuna].filter(Boolean).join(", ")
    : "Santiago, Chile";
  const nombreComercial = config?.nombre_comercial ?? "Moiras Producciones";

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
            {redes.length > 0 && (
              <div className="flex items-center gap-4 mt-6">
                {redes.map((red) => (
                  <a
                    key={red}
                    href={config!.redes_sociales[red]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={red}
                    className={cn(
                      "text-muted-foreground transition-colors",
                      SOCIAL_HOVER_CLASSES[red]
                    )}
                  >
                    <SocialIcon red={red} className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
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
                    className="text-sm text-muted-foreground hover-text-orange transition-colors"
                  >
                    {s.titulo}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/servicios"
                  className="text-sm font-semibold text-primary hover:underline hover-text-orange"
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
                  className="text-sm text-muted-foreground hover-text-orange transition-colors"
                >
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/privacidad"
                  className="text-sm text-muted-foreground hover-text-orange transition-colors"
                >
                  Política de privacidad
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/cookies"
                  className="text-sm text-muted-foreground hover-text-orange transition-colors"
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
                  className="group flex items-center gap-2 text-sm text-muted-foreground transition-colors hover-whatsapp-icon"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0 transition-colors" />
                  <span>{telefono}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${email}`}
                  className="flex items-center gap-2 text-sm text-muted-foreground hover-text-orange transition-colors"
                >
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>{email}</span>
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground hover-text-orange transition-colors">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{direccion}</span>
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
            <p>© {new Date().getFullYear()} {nombreComercial}. Todos los derechos reservados.</p>
            <div className="flex gap-5">
              <Link href="/nosotros" className="hover-text-orange transition-colors">
                Nosotros
              </Link>
              <Link href="/contacto" className="hover-text-orange transition-colors">
                Contacto
              </Link>
              <a
                href="/admin/login"
                target="_blank"
                rel="noopener noreferrer"
                className="hover-text-orange transition-colors"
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
