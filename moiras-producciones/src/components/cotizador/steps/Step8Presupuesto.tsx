import type { CotizadorDraft } from "@/types";
import { SERVICIOS } from "@/config/servicios";
import { cn } from "@/lib/utils";
import TurnstileWidget, { turnstileConfigurado } from "@/components/ui/turnstile-widget";

const PRESUPUESTOS = [
  { valor: "menos_500k", label: "Menos de $500.000" },
  { valor: "500k_1m", label: "$500.000 – $1.000.000" },
  { valor: "1m_2m", label: "$1.000.000 – $2.000.000" },
  { valor: "2m_3m", label: "$2.000.000 – $3.000.000" },
  { valor: "mas_3m", label: "Más de $3.000.000" },
  { valor: "por_definir", label: "Aún por definir" },
];

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
  onSubmit: () => void;
  enviando: boolean;
  error: string | null;
  turnstileToken: string;
  onTurnstileVerify: (token: string) => void;
}

export default function Step8Presupuesto({
  draft,
  updateDraft,
  onPrev,
  onSubmit,
  enviando,
  error,
  turnstileToken,
  onTurnstileVerify,
}: Props) {
  const serviciosSeleccionados = (draft.servicios ?? [])
    .map((slug) => SERVICIOS.find((s) => s.slug === slug)?.titulo)
    .filter(Boolean);

  const consentimientoAceptado = draft.consentimiento_aceptado === true;
  const faltaVerificacion = turnstileConfigurado && !turnstileToken;

  return (
    <div>
      <h2 className="text-xl font-bold text-foreground mb-2">
        Presupuesto estimado
      </h2>
      <p className="text-muted-foreground text-sm mb-6">
        Selecciona el rango de inversión que tienes en mente. Esto nos ayuda a
        ofrecerte los paquetes más adecuados.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        {PRESUPUESTOS.map((p) => (
          <button
            key={p.valor}
            type="button"
            onClick={() => updateDraft({ presupuesto_estimado: p.valor })}
            className={cn(
              "p-3 rounded-xl border-2 text-sm font-medium transition-all text-left",
              draft.presupuesto_estimado === p.valor
                ? "border-primary bg-primary/5 text-primary"
                : "border-border hover:border-primary/40 text-foreground"
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Resumen */}
      <div className="bg-muted rounded-xl p-4 mb-6 text-sm">
        <p className="font-semibold text-foreground mb-2">Resumen de tu solicitud:</p>
        <ul className="flex flex-col gap-1 text-muted-foreground">
          <li>
            <span className="text-foreground font-medium">Nombre: </span>
            {draft.nombre_cliente}
            {draft.nombre_pareja && ` & ${draft.nombre_pareja}`}
          </li>
          <li>
            <span className="text-foreground font-medium">Evento: </span>
            {draft.tipo_evento}
          </li>
          <li>
            <span className="text-foreground font-medium">Fecha: </span>
            {draft.fecha_evento}
          </li>
          <li>
            <span className="text-foreground font-medium">Lugar: </span>
            {draft.lugar_evento}, {draft.region}
          </li>
          {serviciosSeleccionados.length > 0 && (
            <li>
              <span className="text-foreground font-medium">Servicios: </span>
              {serviciosSeleccionados.join(", ")}
            </li>
          )}
        </ul>
      </div>

      <label className="flex items-start gap-2.5 mb-6 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={consentimientoAceptado}
          onChange={(e) => updateDraft({ consentimiento_aceptado: e.target.checked })}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary cursor-pointer"
        />
        <span className="text-xs text-muted-foreground leading-relaxed">
          Autorizo a Moiras Producciones a tratar mis datos personales para
          procesar esta solicitud de cotización, según lo descrito en la{" "}
          <a
            href="/legal/privacidad"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            Política de Privacidad
          </a>
          . No implica ningún compromiso de compra ni reserva de fecha.
        </span>
      </label>

      <div className="mb-4">
        <TurnstileWidget onVerify={onTurnstileVerify} onExpire={() => onTurnstileVerify("")} />
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2 mb-4">
          {error}
        </p>
      )}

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
          onClick={onSubmit}
          disabled={enviando || !consentimientoAceptado || faltaVerificacion}
          title={!consentimientoAceptado ? "Debes aceptar el tratamiento de tus datos para continuar" : undefined}
          className="px-8 py-2.5 rounded-full text-sm font-semibold bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {enviando ? "Enviando..." : "✓ Enviar solicitud"}
        </button>
      </div>
    </div>
  );
}
