import type { CotizadorDraft } from "@/types";
import { cn } from "@/lib/utils";

const RANGOS = [
  { min: 1, max: 50, label: "Hasta 50" },
  { min: 51, max: 100, label: "51 – 100" },
  { min: 101, max: 200, label: "101 – 200" },
  { min: 201, max: 300, label: "201 – 300" },
  { min: 301, max: 999, label: "Más de 300" },
];

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step4Invitados({ draft, updateDraft, onNext, onPrev }: Props) {
  const actual = draft.num_invitados;

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        ¿Cuántos invitados habrá?
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Esto nos ayuda a planificar el equipo necesario para tu evento.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {RANGOS.map((r) => {
          const isSelected = actual !== undefined &&
            actual >= r.min &&
            actual <= r.max;
          return (
            <button
              key={r.label}
              type="button"
              onClick={() => updateDraft({ num_invitados: r.min })}
              className={cn(
                "p-4 rounded-xl border-2 text-left transition-all",
                isSelected
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border hover:border-primary/40 text-foreground"
              )}
            >
              <span className="font-medium text-sm">{r.label} personas</span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          onClick={onPrev}
          className="px-6 py-2.5 rounded-full text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Atrás
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={actual === undefined}
          className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
            actual !== undefined
              ? "bg-primary text-white hover:bg-primary/90"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          }`}
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
