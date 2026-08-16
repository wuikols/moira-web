import Hero, { type HeroSlideData } from "@/components/home/Hero";
import EventTypes from "@/components/home/EventTypes";
import TrustStrip from "@/components/home/TrustStrip";
import ServicesGrid from "@/components/home/ServicesGrid";
import HowWeWork from "@/components/home/HowWeWork";
import GalleryPreview from "@/components/home/GalleryPreview";
import Testimonials from "@/components/home/Testimonials";
import CTABanner from "@/components/home/CTABanner";
import { createClient } from "@/lib/supabase/server";
import { urlPublicaImagen, getConfiguracionSitio } from "@/lib/config-sitio";
import type { PortafolioItem, HeroSlide } from "@/types";

export const revalidate = 60;

export default async function HomePage() {
  let portafolioItems: PortafolioItem[] = [];
  let heroSlides: HeroSlideData[] = [];
  const config = await getConfiguracionSitio();

  try {
    const supabase = await createClient();
    const [{ data: portafolioData }, { data: slidesData }] = await Promise.all([
      supabase
        .from("portafolio")
        .select("*")
        .order("destacado", { ascending: false })
        .order("orden", { ascending: true })
        .limit(5),
      supabase
        .from("hero_slides")
        .select("*")
        .eq("activo", true)
        .order("orden", { ascending: true }),
    ]);
    portafolioItems = portafolioData ?? [];
    heroSlides = ((slidesData ?? []) as HeroSlide[]).map((s) => ({
      imagen: urlPublicaImagen(s.imagen_path),
      alt: s.titulo,
      titulo: s.titulo,
      script: s.script ?? undefined,
      descripcion: s.descripcion,
      flip: s.flip,
    }));
  } catch {
    // Supabase no configurado aún – se usa la galería y el slider de respaldo
  }

  return (
    <>
      <Hero slides={heroSlides} telefono={config?.telefono} />
      <EventTypes />
      <TrustStrip />
      <ServicesGrid />
      <HowWeWork />
      <GalleryPreview items={portafolioItems} />
      <Testimonials />
      <CTABanner />
    </>
  );
}
