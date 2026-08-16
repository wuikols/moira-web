import type { Metadata } from "next";
import Image from "next/image";
import { Phone, Mail, MapPin } from "lucide-react";
import ContactoForm from "@/components/home/ContactoForm";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import { telefonoWhatsappCL } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Contáctanos para cotizar tu evento o resolver cualquier consulta. Respondemos dentro de 48 horas hábiles.",
};

export default async function ContactoPage() {
  const config = await getConfiguracionSitio();
  const WA = telefonoWhatsappCL(config?.telefono);
  const telefono = config?.telefono ?? "+56 9 1234 5678";
  const email = config?.email_contacto ?? "ventas@moirasproducciones.cl";
  return (
    <>
      <section className="relative -mt-16 md:-mt-[72px] pt-24 pb-16 md:pb-24 overflow-hidden border-b border-border bg-[#0B0B0D]">
        <Image
          src="/images/santiago-cityscape-v2.png"
          alt=""
          aria-hidden
          fill
          sizes="100vw"
          className="object-cover opacity-70 blur-[2px] scale-110"
        />
        <div className="absolute inset-0 bg-[#0B0B0D]/60" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B0B0D] to-transparent" />

        <div className="container-site relative z-10 max-w-3xl">
          <Breadcrumbs light items={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]} />
          <p className="font-script text-3xl text-primary mt-6 -rotate-1">
            estamos a un mensaje de distancia
          </p>
          <h1 className="font-heading text-4xl md:text-5xl text-white mt-1 mb-4">
            Hablemos de tu <span className="text-primary">evento</span>
          </h1>
          <p className="text-lg text-white/70">
            ¿Tienes una pregunta o quieres saber más sobre nuestros servicios?
            Escríbenos y te respondemos a la brevedad.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-site">
          <div className="grid md:grid-cols-2 gap-16">
            {/* Info */}
            <div>
              <p className="font-script text-2xl text-primary rotate-1 mb-1">
                elige cómo prefieres hablar con nosotros
              </p>
              <h2 className="font-heading text-2xl text-foreground mb-6">
                Información de contacto
              </h2>

              <div className="flex flex-col gap-5">
                <a
                  href={`https://wa.me/${WA}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors group"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                    <Phone className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      WhatsApp
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {telefono}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Respuesta en menos de 2 horas
                    </p>
                  </div>
                </a>

                <a
                  href={`mailto:${email}`}
                  className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors group"
                >
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      Email
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {email}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Respuesta dentro de 48 horas hábiles
                    </p>
                  </div>
                </a>

                <div className="flex items-start gap-4 p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                    <MapPin className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">Cobertura</p>
                    <p className="text-sm text-muted-foreground">Todo Chile</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Desplazamiento con costo adicional fuera de RM
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Formulario */}
            <div>
              <h2 className="font-heading text-2xl text-foreground mb-6">
                Envíanos un mensaje
              </h2>
              <ContactoForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
