import type { CotizadorDraft } from "@/types";
import { cn } from "@/lib/utils";

const OPCIONES = [
  { valor: "instagram", label: "Instagram", emoji: "📸" },
  { valor: "facebook", label: "Facebook", emoji: "📘" },
  { valor: "google", label: "Búsqueda en Google", emoji: "🔍" },
  { valor: "recomendacion", label: "Recomendación de amigos/familia", emoji: "❤️" },
  { valor: "otro_novio", label: "Otro novio/a nos recomendó", emoji: "💍" },
  { valor: "feria", label: "Feria de novios", emoji: "🎪" },
  { valor: "otro", label: "Otra fuente", emoji: "✨" },
];

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step7ComoNosConocio({ draft, updateDraft, onNext, onPrev }: Props) {
  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        ¿Cómo nos conociste?
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Esta información nos ayuda a entender cómo llegar a más personas. Es
        opcional.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
        {OPCIONES.map((o) => (
          <button
            key={o.valor}
            type="button"
            onClick={() => updateDraft({ como_conocio: o.valor })}
            className={cn(
              "flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all",
              draft.como_conocio === o.valor
                ? "border-primary bg-primary/5 text-primary"
                : "border-border hover:border-primary/40 text-foreground"
            )}
          >
            <span className="text-xl">{o.emoji}</span>
            <span className="font-medium text-sm">{o.label}</span>
          </button>
        ))}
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
          className="px-6 py-2.5 rounded-full text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all"
        >
          Continuar →
        </button>
      </div>
    </div>
  );
}
