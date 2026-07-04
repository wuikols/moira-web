import AmbientGlow from "@/components/ui/ambient-glow";

const TESTIMONIOS = [
  {
    cita: "El equipo entendió lo que queríamos sin tener que explicarlo dos veces. Todo fluyó como si llevaran meses conociéndonos.",
    nombre: "Javiera Solís",
    rol: "Novia, matrimonio en Viña del Mar",
  },
  {
    cita: "Coordinaron nuestra cena de fin de año para 200 personas sin un solo contratiempo. Profesionales de principio a fin.",
    nombre: "Matías Bralic",
    rol: "Gerente de Marketing, evento corporativo",
  },
  {
    cita: "Las fotos de la graduación de mi hija quedaron espectaculares. Volveríamos a contratarlos sin dudarlo.",
    nombre: "Constanza Ureta",
    rol: "Apoderada, Colegio Saint George",
  },
  {
    cita: "Desde la decoración hasta la música, todo estuvo pensado al detalle. Nuestros invitados no dejan de hablar del evento.",
    nombre: "Diego Fuentes",
    rol: "Novio, matrimonio en Santiago",
  },
];

// Se duplica la lista para lograr un loop continuo y perfecto (-50% de desplazamiento)
const MARQUEE_ITEMS = [...TESTIMONIOS, ...TESTIMONIOS];

export default function Testimonials() {
  return (
    <section className="relative py-20 md:py-28 border-y border-border overflow-hidden">
      <AmbientGlow />
      <div className="container-site relative z-10">
        <p className="font-script text-3xl text-primary rotate-1 mb-1">
          voces reales, historias reales
        </p>
        <h2 className="font-heading text-3xl md:text-4xl text-foreground mb-10">
          Lo que dicen de <span className="text-primary">nosotros</span>
        </h2>
      </div>

      <div className="group/marquee relative z-10 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]">
        <div className="animate-marquee flex w-max gap-6 group-hover/marquee:[animation-play-state:paused]">
          {MARQUEE_ITEMS.map((t, i) => (
            <div
              key={`${t.nombre}-${i}`}
              className="w-[320px] sm:w-[380px] shrink-0 rounded-xl border border-border bg-card p-8 flex flex-col shadow-sm"
            >
              <p className="text-lg text-foreground leading-relaxed mb-6 flex-1">
                &ldquo;{t.cita}&rdquo;
              </p>
              <div>
                <p className="text-sm font-semibold text-primary">{t.nombre}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{t.rol}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
