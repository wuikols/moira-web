import { Camera } from "lucide-react";
import { SERVICIOS } from "@/config/servicios";
import { SERVICIO_ICON_MAP } from "@/config/servicio-icons";
import type { CotizadorDraft } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step5Servicios({ draft, updateDraft, onNext, onPrev }: Props) {
  const seleccionados = draft.servicios ?? [];

  function toggle(slug: string) {
    const nuevo = seleccionados.includes(slug)
      ? seleccionados.filter((s) => s !== slug)
      : [...seleccionados, slug];
    updateDraft({ servicios: nuevo });
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        ¿Qué servicios necesitas?
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Puedes seleccionar uno o varios servicios.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8 max-h-[260px] overflow-y-auto pr-1">
        {SERVICIOS.map((s) => {
          const isSelected = seleccionados.includes(s.slug);
          const Icon = SERVICIO_ICON_MAP[s.icono] ?? Camera;
          return (
            <button
              key={s.slug}
              type="button"
              onClick={() => toggle(s.slug)}
              className={cn(
                "flex items-start gap-4 p-4 rounded-xl border-2 text-left transition-all",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              )}
            >
              <div
                className={cn(
                  "flex items-center justify-center w-10 h-10 rounded-lg shrink-0 transition-all",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <p
                  className={cn(
                    "font-medium text-sm",
                    isSelected ? "text-primary" : "text-foreground"
                  )}
                >
                  {s.titulo}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {s.descripcion_corta}
                </p>
              </div>
              <div
                className={cn(
                  "flex items-center justify-center w-5 h-5 rounded mt-0.5 border-2 shrink-0 transition-all",
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border"
                )}
              >
                {isSelected && <span className="text-xs leading-none">✓</span>}
              </div>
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
          disabled={seleccionados.length === 0}
          className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
            seleccionados.length > 0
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
