import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn, telefonoWhatsappCL } from "@/lib/utils";
import { getConfiguracionSitio } from "@/lib/config-sitio";

export default async function CTABanner() {
  const config = await getConfiguracionSitio();
  const WA = telefonoWhatsappCL(config?.telefono);
  return (
    <section className="relative py-24 md:py-32 overflow-hidden">
      <Image
        src="/images/cta-banner-v2.png"
        alt="Recepción de matrimonio con invitados bailando bajo luces cálidas"
        fill
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-background/70" />

      <div className="container-site relative z-10">
        <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-background/85 p-8 backdrop-blur-xl shadow-2xl shadow-black/40 md:p-12 text-center">
          <h2 className="font-heading text-3xl md:text-5xl text-foreground mb-5 text-balance">
            ¿Listo para crear recuerdos que duren toda la vida?
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto mb-10">
            Cuéntanos sobre tu evento y te enviamos una propuesta
            personalizada sin compromiso.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/cotizar" className={cn(buttonVariants({ size: "lg" }))}>
              Cotizar mi evento
            </Link>

            <a
              href={`https://wa.me/${WA}?text=${encodeURIComponent("Hola! Quiero cotizar un evento con Moiras Producciones")}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              <Phone className="h-4 w-4" />
              Hablar por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
