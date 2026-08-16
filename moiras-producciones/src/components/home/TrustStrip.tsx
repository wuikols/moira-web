import { AnimatedStat } from "@/components/ui/animated-stat";

const STATS = [
  { target: 180, decimals: 0, prefix: "+", suffix: "", label: "eventos realizados" },
  { target: 5, decimals: 0, prefix: "", suffix: " años", label: "de trayectoria" },
  { target: 4.9, decimals: 1, prefix: "", suffix: "", label: "valoración promedio" },
];

export default function TrustStrip() {
  return (
    <section className="border-y border-border bg-card/50">
      <div className="container-site py-10">
        <div className="grid grid-cols-3 divide-x divide-border">
          {STATS.map((stat, i) => (
            <AnimatedStat
              key={stat.label}
              {...stat}
              delay={i * 0.08}
              className="px-2"
              valueClassName="text-2xl md:text-4xl"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
