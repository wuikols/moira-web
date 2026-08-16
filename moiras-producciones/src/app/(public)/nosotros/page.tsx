import type { Metadata } from "next";
import Image from "next/image";
import Breadcrumbs from "@/components/layout/Breadcrumbs";
import CTABanner from "@/components/home/CTABanner";
import { AnimatedStat } from "@/components/ui/animated-stat";
import ValueCard from "@/components/nosotros/ValueCard";
import AmbientGlow from "@/components/ui/ambient-glow";
import FloatingDecor from "@/components/ui/floating-decor";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "Conoce al equipo de Moiras Producciones, nuestra historia y los valores que nos guían en cada evento.",
};

const VALUES: { icon: "Heart" | "Star" | "Users" | "Award"; titulo: string; descripcion: string }[] = [
  {
    icon: "Heart",
    titulo: "Pasión",
    descripcion:
      "Cada evento es único y lo tratamos con la dedicación que merece. Nos apasiona capturar emociones y crear experiencias memorables.",
  },
  {
    icon: "Star",
    titulo: "Excelencia",
    descripcion:
      "No nos conformamos con lo bueno. Buscamos la perfección en cada fotografía, cada toma de video y cada detalle de decoración.",
  },
  {
    icon: "Users",
    titulo: "Compromiso",
    descripcion:
      "Somos tu equipo desde el primer contacto hasta la entrega final. Tu satisfacción es nuestra mayor recompensa.",
  },
  {
    icon: "Award",
    titulo: "Experiencia",
    descripcion:
      "Con más de 5 años y 180 eventos realizados, tenemos el know-how para manejar cualquier situación con profesionalismo.",
  },
];

const STATS: {
  target?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  text?: string;
  label: string;
}[] = [
  { target: 180, prefix: "+", label: "Eventos realizados" },
  { target: 5, suffix: " años", label: "De experiencia" },
  { target: 4.9, decimals: 1, label: "Valoración promedio" },
  { text: "Chile", label: "Cobertura nacional" },
];

export default function NosotrosPage() {
  return (
    <>
      {/* Hero — sección con foto, siempre en tratamiento oscuro sin importar el tema del sitio */}
      <section className="relative -mt-16 md:-mt-[72px] pt-24 pb-24 md:pb-32 overflow-hidden bg-[#0B0B0D]">
        <Image
          src="/images/nosotros-equipo-v2.png"
          alt="Equipo de Moiras Producciones coordinando un evento"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[#0B0B0D]/72" />

        <div className="container-site relative z-10 max-w-3xl">
          <Breadcrumbs light items={[{ label: "Inicio", href: "/" }, { label: "Nosotros" }]} />
          <p className="font-script text-3xl md:text-4xl text-primary mt-8 -rotate-1">
            las personas detrás de tu evento
          </p>
          <h1 className="font-heading text-4xl md:text-5xl text-white mt-2 mb-6 text-balance">
            Una empresa chilena con el <span className="text-primary">corazón</span> en cada evento
          </h1>
          <p className="text-lg text-white/70 leading-relaxed">
            Moiras Producciones nació de la convicción de que cada momento
            importante merece ser inmortalizado con arte y profesionalismo.
            Somos un equipo apasionado de fotógrafos, cineastas y
            coordinadores de eventos basados en Chile.
          </p>
        </div>
      </section>

      {/* Historia */}
      <section className="py-20 md:py-28">
        <div className="container-site">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="font-heading text-3xl text-foreground mb-5">
                Más de 5 años <span className="text-primary">creando recuerdos</span>
              </h2>
              <div className="flex flex-col gap-4 text-muted-foreground leading-relaxed">
                <p>
                  Fundada en 2019, Moiras Producciones comenzó como un pequeño
                  estudio de fotografía de matrimonios. Con el tiempo, la
                  confianza de nuestros clientes nos llevó a expandir nuestros
                  servicios a video cinematográfico, decoración y coordinación
                  integral de eventos.
                </p>
                <p>
                  Hoy contamos con un equipo multidisciplinario que ha
                  trabajado en más de 180 bodas y graduaciones a lo largo de
                  Chile, siempre con el mismo compromiso de calidad y atención
                  personalizada.
                </p>
                <p>
                  Nos especializamos en bodas y ceremonias de graduación,
                  aunque también atendemos cumpleaños, eventos corporativos y
                  cualquier celebración que merezca ser recordada.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {STATS.map((stat, i) => (
                <AnimatedStat
                  key={stat.label}
                  {...stat}
                  delay={i * 0.08}
                  className="p-6 rounded-xl bg-card border border-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_14px_-6px_var(--color-primary)]"
                  valueClassName="text-3xl"
                />
              ))}
            </div>
          </div>

          <div className="relative mt-16 h-64 md:h-80 rounded-2xl overflow-hidden">
            <Image
              src="/images/servicio-fotografia-matrimonio-v2.png"
              alt="Fotógrafos de Moiras Producciones capturando un momento en un evento"
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-[#0B0B0D]/10 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
              <p className="font-script text-2xl md:text-3xl text-primary -rotate-1 mb-1">
                así trabajamos, así cuidamos cada detalle
              </p>
              <p className="text-white/80 text-sm md:text-base max-w-lg">
                Cada evento que producimos lleva la misma dedicación que verás
                en tu propia celebración.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Valores */}
      <section className="relative py-20 md:py-28 border-y border-border overflow-hidden">
        <AmbientGlow />
        <FloatingDecor />
        <div className="container-site relative z-10">
          <p className="font-script text-3xl text-primary rotate-1 mb-1">
            lo que nos guía en cada evento
          </p>
          <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-12 max-w-xl">
            Nuestros <span className="text-primary">valores</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((value, i) => (
              <ValueCard key={value.titulo} value={value} index={i} />
            ))}
          </div>
        </div>
      </section>

      <CTABanner />
    </>
  );
}
