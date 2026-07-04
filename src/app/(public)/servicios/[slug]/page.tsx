import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Camera, Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { SERVICIOS, getServicio, getSlugs } from "@/config/servicios";
import { SERVICIO_ICON_MAP } from "@/config/servicio-icons";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import CTABanner from "@/components/home/CTABanner";
import OtrosServiciosCarousel from "@/components/servicios/OtrosServiciosCarousel";

const FAQ = [
  {
    pregunta: "¿Con cuánta anticipación debo reservar?",
    respuesta:
      "Recomendamos reservar con al menos 3 meses de anticipación para asegurar disponibilidad, aunque coordinamos fechas más próximas según el calendario del equipo.",
  },
  {
    pregunta: "¿Cómo funciona el pago?",
    respuesta:
      "Solicitamos un abono para reservar la fecha y el saldo restante antes del día del evento. Los detalles se definen en tu propuesta personalizada.",
  },
  {
    pregunta: "¿Trabajan fuera de Santiago?",
    respuesta:
      "Sí, cubrimos eventos en todo Chile. Los traslados fuera de la Región Metropolitana se cotizan por separado.",
  },
];

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const servicio = getServicio(slug);
  if (!servicio) return {};
  return {
    title: servicio.titulo,
    description: servicio.descripcion_corta,
  };
}

export default async function ServicioPage({ params }: Props) {
  const { slug } = await params;
  const servicio = getServicio(slug);
  if (!servicio) notFound();

  const Icon = SERVICIO_ICON_MAP[servicio.icono] ?? Camera;
  const otrosServicios = SERVICIOS.filter((s) => s.slug !== slug);

  return (
    <>
      {/* Hero — sección con foto, siempre en tratamiento oscuro sin importar el tema del sitio */}
      <section className="relative -mt-16 md:-mt-[72px] pt-24 pb-24 md:pb-32 overflow-hidden bg-[#0B0B0D]">
        {servicio.imagen_hero && (
          <>
            <Image
              src={servicio.imagen_hero}
              alt={servicio.titulo}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-[#0B0B0D]/72" />
          </>
        )}

        <div className="container-site relative z-10 max-w-3xl">
          <Breadcrumbs
            light
            items={[
              { label: "Inicio", href: "/" },
              { label: "Servicios", href: "/servicios" },
              { label: servicio.titulo },
            ]}
          />
          <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-primary/15 mt-8 mb-6">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <h1 className="font-heading text-4xl md:text-5xl text-white mb-4">
            {servicio.titulo}
          </h1>
          <p className="text-lg md:text-xl text-white/70 leading-relaxed mb-8">
            {servicio.descripcion_corta}
          </p>
          <Link href="/cotizar" className={cn(buttonVariants({ size: "lg" }))}>
            Cotizar este servicio
          </Link>
        </div>
      </section>

      {/* Descripción + Features */}
      <section className="py-16 md:py-24">
        <div className="container-site">
          <div className="grid md:grid-cols-2 gap-16">
            <div>
              <h2 className="font-heading text-2xl text-foreground mb-5">
                ¿Qué incluye?
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {servicio.descripcion_larga}
              </p>
              <Link
                href="/contacto"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                Consultar disponibilidad
              </Link>
            </div>

            <div>
              <h2 className="font-heading text-2xl text-foreground mb-5">
                Lo que obtienes
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {servicio.features.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-3 p-3 rounded-lg bg-card border border-border"
                  >
                    <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span className="text-sm text-foreground">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 md:py-20 bg-card/50 border-y border-border">
        <div className="container-site max-w-2xl">
          <h2 className="font-heading text-2xl text-foreground mb-6">
            Preguntas frecuentes
          </h2>
          <Accordion>
            {FAQ.map((item) => (
              <AccordionItem key={item.pregunta} value={item.pregunta}>
                <AccordionTrigger>{item.pregunta}</AccordionTrigger>
                <AccordionContent>{item.respuesta}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Otros servicios */}
      {otrosServicios.length > 0 && (
        <section className="py-16 md:py-20 overflow-hidden">
          <div className="container-site">
            <h2 className="font-heading text-2xl text-foreground mb-8">
              Otros servicios
            </h2>
            <OtrosServiciosCarousel items={otrosServicios} />
          </div>
        </section>
      )}

      <CTABanner />
    </>
  );
}
