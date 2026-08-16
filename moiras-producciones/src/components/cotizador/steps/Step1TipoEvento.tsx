import type { CotizadorDraft, EventoTipo } from "@/types";
import { cn } from "@/lib/utils";

const TIPOS: { valor: EventoTipo; label: string; emoji: string }[] = [
  { valor: "boda", label: "Boda / Matrimonio", emoji: "💍" },
  { valor: "graduacion", label: "Graduación", emoji: "🎓" },
  { valor: "cumpleanos", label: "Cumpleaños", emoji: "🎂" },
  { valor: "corporativo", label: "Evento corporativo", emoji: "🏢" },
  { valor: "otro", label: "Otro tipo de evento", emoji: "✨" },
];

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step1TipoEvento({ draft, updateDraft, onNext }: Props) {
  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        ¿Qué tipo de evento es?
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Selecciona el tipo de celebración que quieres producir.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {TIPOS.map((t) => (
          <button
            key={t.valor}
            type="button"
            onClick={() => updateDraft({ tipo_evento: t.valor })}
            className={cn(
              "flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all",
              draft.tipo_evento === t.valor
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/40"
            )}
          >
            <span className="text-2xl">{t.emoji}</span>
            <span
              className={cn(
                "font-medium text-sm",
                draft.tipo_evento === t.valor
                  ? "text-primary"
                  : "text-foreground"
              )}
            >
              {t.label}
            </span>
          </button>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onNext}
          disabled={!draft.tipo_evento}
          className={cn(
            "px-6 py-2.5 rounded-full text-sm font-semibold transition-all",
            draft.tipo_evento
              ? "bg-primary text-white hover:bg-primary/90"
              : "bg-muted text-muted-foreground cursor-not-allowed"
          )}
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
