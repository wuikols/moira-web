import Hero from "@/components/home/Hero";
import EventTypes from "@/components/home/EventTypes";
import TrustStrip from "@/components/home/TrustStrip";
import ServicesGrid from "@/components/home/ServicesGrid";
import HowWeWork from "@/components/home/HowWeWork";
import GalleryPreview from "@/components/home/GalleryPreview";
import Testimonials from "@/components/home/Testimonials";
import CTABanner from "@/components/home/CTABanner";
import { createClient } from "@/lib/supabase/server";
import type { PortafolioItem } from "@/types";

export const revalidate = 60;

export default async function HomePage() {
  let portafolioItems: PortafolioItem[] = [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("portafolio")
      .select("*")
      .order("destacado", { ascending: false })
      .order("orden", { ascending: true })
      .limit(5);
    portafolioItems = data ?? [];
  } catch {
    // Supabase no configurado aún – se usa la galería de respaldo
  }

  return (
    <>
      <Hero />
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
