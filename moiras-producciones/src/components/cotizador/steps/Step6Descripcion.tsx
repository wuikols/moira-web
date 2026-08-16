import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import type { CotizadorDraft } from "@/types";

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step6Descripcion({ draft, updateDraft, onNext, onPrev }: Props) {
  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        Cuéntanos más sobre tu evento
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Cualquier detalle adicional nos ayuda a preparar una propuesta más
        personalizada. Este paso es opcional.
      </p>

      <div className="flex flex-col gap-1.5 mb-8">
        <Label htmlFor="descripcion">Descripción (opcional)</Label>
        <Textarea
          id="descripcion"
          rows={6}
          placeholder="Ej: Queremos una boda íntima en un viñedo, estilo boho chic, con decoración en tonos tierra y flores silvestres. La ceremonia sería a las 5pm y la recepción hasta la medianoche..."
          value={draft.descripcion ?? ""}
          onChange={(e) => updateDraft({ descripcion: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">
          {(draft.descripcion ?? "").length}/500 caracteres
        </p>
      </div>

      <div className="mt-auto flex justify-between pt-8">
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
