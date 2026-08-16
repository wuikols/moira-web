import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import SliderManager from "@/components/admin/SliderManager";
import ConfiguracionLayout from "@/components/admin/ConfiguracionLayout";
import { esUsuarioAdmin } from "@/lib/crm/auth";
import type { HeroSlide } from "@/types";

export const metadata: Metadata = { title: "Slider de inicio | Admin" };
export const revalidate = 0;

export default async function AdminSliderPage() {
  const supabase = await createClient();

  const { data: tienePermiso } = await supabase.rpc("has_permission", {
    p_recurso: "portafolio",
    p_accion: "read",
  });

  if (!tienePermiso) {
    return (
      <div className="max-w-lg">
        <h1 className="font-heading text-2xl text-foreground mb-2">Slider de inicio</h1>
        <p className="text-muted-foreground">
          No tienes permiso para ver esta sección. Pídele a un administrador
          que te otorgue acceso a &quot;Portafolio&quot;.
        </p>
      </div>
    );
  }

  const [{ data }, esAdmin] = await Promise.all([
    supabase.from("hero_slides").select("*").order("orden", { ascending: true }),
    esUsuarioAdmin(),
  ]);
  const slides: HeroSlide[] = (data ?? []) as HeroSlide[];

  return (
    <ConfiguracionLayout activa="slider" esAdmin={esAdmin}>
      <div className="w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Slider de inicio</h1>
            <p className="text-sm text-muted-foreground">
              Las diapositivas grandes que rotan en la portada del sitio (www.moirasproducciones.cl).
              Si no hay ninguna activa, se muestran las de respaldo por defecto.
            </p>
          </div>
          <span className="text-sm text-muted-foreground">{slides.length} slides</span>
        </div>

        <SliderManager slides={slides} />
      </div>
    </ConfiguracionLayout>
  );
}
