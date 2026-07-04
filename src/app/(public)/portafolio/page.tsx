import type { Metadata } from "next";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import PortafolioGallery from "@/components/portafolio/PortafolioGallery";
import CTABanner from "@/components/home/CTABanner";
import type { PortafolioItem } from "@/types";

export const metadata: Metadata = {
  title: "Portafolio",
  description:
    "Galería de bodas, graduaciones y eventos producidos por Moiras Producciones en Chile.",
};

export const revalidate = 60;

export default async function PortafolioPage() {
  let items: PortafolioItem[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("portafolio")
      .select("*")
      .order("orden", { ascending: true });
    items = data ?? [];
  } catch {
    // Supabase no configurado aún – galería vacía
  }

  return (
    <>
      <section className="relative -mt-16 md:-mt-[72px] pt-24 pb-16 md:pb-24 overflow-hidden border-b border-border bg-[#0B0B0D]">
        <Image
          src="/images/cta-banner-v2.png"
          alt=""
          aria-hidden
          fill
          sizes="100vw"
          className="object-cover opacity-70 blur-[2px] scale-110"
        />
        <div className="absolute inset-0 bg-[#0B0B0D]/60" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B0B0D] to-transparent" />

        <div className="container-site relative z-10 max-w-3xl">
          <Breadcrumbs light items={[{ label: "Inicio", href: "/" }, { label: "Portafolio" }]} />
          <p className="font-script text-3xl text-primary mt-6 -rotate-1">
            momentos que hablan solos
          </p>
          <h1 className="font-heading text-4xl md:text-5xl text-white mt-1 mb-4">
            Nuestro <span className="text-primary">portafolio</span>
          </h1>
          <p className="text-lg text-white/70 leading-relaxed">
            Una muestra de los eventos que hemos tenido el honor de capturar y
            producir a lo largo de Chile.
          </p>
        </div>
      </section>

      <section className="py-12 md:py-20">
        <div className="container-site">
          <PortafolioGallery items={items} />
        </div>
      </section>

      <CTABanner />
    </>
  );
}
