import { useState } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTelefonoCL, isValidEmail, isValidTelefonoCL } from "@/lib/utils";
import type { CotizadorDraft } from "@/types";

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step3DatosCliente({ draft, updateDraft, onNext, onPrev }: Props) {
  const esBoda = draft.tipo_evento === "boda";
  const [emailTouched, setEmailTouched] = useState(false);
  const [telefonoTouched, setTelefonoTouched] = useState(false);

  const emailValida = !draft.email || isValidEmail(draft.email);
  const mostrarErrorEmail = emailTouched && !!draft.email && !emailValida;

  const telefonoValido = !draft.telefono || isValidTelefonoCL(draft.telefono);
  const mostrarErrorTelefono = telefonoTouched && !!draft.telefono && !telefonoValido;

  const isValid =
    !!draft.nombre_cliente?.trim() &&
    !!draft.email?.trim() &&
    isValidEmail(draft.email ?? "") &&
    !!draft.telefono?.trim() &&
    isValidTelefonoCL(draft.telefono ?? "");

  return (
    <div className="grid gap-8 md:grid-cols-5">
      <div className="md:col-span-3">
        <h2 className="text-xl font-bold text-foreground mb-2">Tus datos</h2>
        <p className="text-muted-foreground text-sm mb-6">
          Para enviarte la propuesta necesitamos tus datos de contacto.
        </p>

        <div className="flex flex-col gap-4 mb-8">
          {esBoda ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="nombre">Tu nombre *</Label>
                <Input
                  id="nombre"
                  placeholder="Nombre completo"
                  value={draft.nombre_cliente ?? ""}
                  onChange={(e) => updateDraft({ nombre_cliente: e.target.value.toUpperCase() })}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pareja">Nombre de tu pareja</Label>
                <Input
                  id="pareja"
                  placeholder="Nombre de tu pareja"
                  value={draft.nombre_pareja ?? ""}
                  onChange={(e) => updateDraft({ nombre_pareja: e.target.value.toUpperCase() })}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nombre">Nombre completo *</Label>
              <Input
                id="nombre"
                placeholder="Nombre completo"
                value={draft.nombre_cliente ?? ""}
                onChange={(e) => updateDraft({ nombre_cliente: e.target.value.toUpperCase() })}
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Correo electrónico *</Label>
            <Input
              id="email"
              type="email"
              placeholder="correo@ejemplo.cl"
              value={draft.email ?? ""}
              onChange={(e) => updateDraft({ email: e.target.value })}
              onBlur={() => setEmailTouched(true)}
              aria-invalid={mostrarErrorEmail}
            />
            {mostrarErrorEmail && (
              <p className="text-xs text-destructive">
                Ingresa un correo válido, con @ y dominio (ej: nombre@dominio.cl).
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="telefono">Teléfono / WhatsApp *</Label>
            <Input
              id="telefono"
              type="tel"
              placeholder="+56 9 1234 5678"
              value={draft.telefono ?? ""}
              onChange={(e) => updateDraft({ telefono: formatTelefonoCL(e.target.value) })}
              onBlur={() => setTelefonoTouched(true)}
              aria-invalid={mostrarErrorTelefono}
            />
            {mostrarErrorTelefono && (
              <p className="text-xs text-destructive">
                Ingresa un teléfono chileno completo, ej: +56 9 1234 5678.
              </p>
            )}
          </div>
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
            disabled={!isValid}
            className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
              isValid
                ? "bg-primary text-white hover:bg-primary/90"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            }`}
          >
            Continuar →
          </button>
        </div>
      </div>

      <div className="hidden md:col-span-2 md:block">
        <div className="relative h-full min-h-[420px] overflow-hidden rounded-2xl">
          <Image
            src="/images/cotizador-datos-cliente-v2.png"
            alt="Manos brindando con copas de espumante al atardecer, con luces cálidas de fondo"
            fill
            sizes="(min-width: 768px) 40vw, 0px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <p className="font-heading text-lg text-white">Estamos por brindar</p>
            <p className="text-sm text-white/80 mt-1">
              Con tus datos te contactamos dentro de 48 horas hábiles para dar el primer paso.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
