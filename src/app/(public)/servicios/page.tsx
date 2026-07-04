import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { SERVICIOS } from "@/config/servicios";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import CTABanner from "@/components/home/CTABanner";

export const metadata: Metadata = {
  title: "Servicios",
  description:
    "Fotografía de matrimonio, video cinematográfico, fotografía de graduación, decoración y coordinación de eventos en Chile.",
};

export default function ServiciosPage() {
  return (
    <>
      <section className="relative -mt-16 md:-mt-[72px] pt-24 pb-16 md:pb-24 border-b border-border">
        <div className="container-site max-w-3xl">
          <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Servicios" }]} />
          <h1 className="font-heading text-4xl md:text-5xl text-foreground mt-6 mb-4">
            Nuestros <span className="text-primary">servicios</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Desde la fotografía hasta la coordinación completa de tu evento,
            somos tu equipo integral para bodas, graduaciones y eventos
            corporativos en Chile.
          </p>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-site">
          <div className="flex flex-col gap-6">
            {SERVICIOS.map((s) => (
              <Link
                key={s.slug}
                href={`/servicios/${s.slug}`}
                className="group grid grid-cols-1 md:grid-cols-[220px_1fr_auto] gap-6 items-center rounded-xl border border-border p-4 md:p-5 transition-colors hover:border-primary/40"
              >
                <div className="relative h-40 md:h-28 w-full overflow-hidden rounded-lg">
                  {s.imagen_hero && (
                    <Image
                      src={s.imagen_hero}
                      alt={s.titulo}
                      fill
                      sizes="220px"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </div>

                <div>
                  <h2 className="font-heading text-xl text-foreground group-hover:text-primary transition-colors mb-2">
                    {s.titulo}
                  </h2>
                  <p className="text-muted-foreground mb-3 leading-relaxed">
                    {s.descripcion_corta}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {s.features.slice(0, 4).map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-2 text-sm text-muted-foreground"
                      >
                        <Check className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-end md:justify-center shrink-0">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                    Ver más <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CTABanner />
    </>
  );
}
