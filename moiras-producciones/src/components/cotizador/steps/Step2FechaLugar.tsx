"use client";

import { useState } from "react";
import Image from "next/image";
import { CalendarIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { REGIONES, PROVINCIAS_RM, getComunas } from "@/config/ubicaciones";
import type { CotizadorDraft } from "@/types";

const REGION_FIJA = "Región Metropolitana";

const REGION_OPTIONS: ComboboxOption[] = REGIONES.map((r) => ({
  value: r.nombre,
  label: r.nombre,
  disabled: !r.disponible,
  note: r.disponible ? undefined : "Próximamente",
}));

const PROVINCIA_OPTIONS: ComboboxOption[] = PROVINCIAS_RM.map((p) => ({
  value: p.nombre,
  label: p.nombre,
}));

interface Props {
  draft: CotizadorDraft;
  updateDraft: (u: Partial<CotizadorDraft>) => void;
  onNext: () => void;
  onPrev: () => void;
}

export default function Step2FechaLugar({ draft, updateDraft, onNext, onPrev }: Props) {
  const isValid =
    !!draft.fecha_evento &&
    !!draft.hora_inicio &&
    !!draft.hora_termino &&
    !!draft.lugar_evento &&
    !!draft.provincia &&
    !!draft.comuna;
  const [calendarOpen, setCalendarOpen] = useState(false);

  const fechaLabel = draft.fecha_evento
    ? (() => {
        const [y, m, d] = draft.fecha_evento!.split("-").map(Number);
        return new Date(y, m - 1, d).toLocaleDateString("es-CL", {
          day: "numeric",
          month: "long",
          year: "numeric",
        });
      })()
    : null;

  const comunaOptions: ComboboxOption[] = getComunas(REGION_FIJA, draft.provincia ?? "").map(
    (c) => ({ value: c, label: c })
  );

  function handleProvinciaChange(provincia: string) {
    updateDraft({ provincia, comuna: undefined, region: undefined });
  }

  function handleComunaChange(comuna: string) {
    updateDraft({ comuna, region: `${comuna}, ${REGION_FIJA}` });
  }

  return (
    <div className="grid gap-8 md:grid-cols-5">
      <div className="md:col-span-3">
        <h2 className="text-xl font-bold text-foreground mb-2">
          ¿Cuándo y dónde será?
        </h2>
        <p className="text-muted-foreground text-sm mb-6">
          Indícanos la fecha y el lugar del evento.
        </p>

        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha">Fecha del evento</Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger
                id="fecha"
                className={cn(
                  "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-input/50 px-3 text-left text-base outline-none transition-colors hover:bg-input/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm",
                  !fechaLabel && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
                {fechaLabel ?? "Selecciona la fecha"}
              </PopoverTrigger>
              <PopoverContent align="start">
                <Calendar
                  value={draft.fecha_evento}
                  minDate={new Date()}
                  onSelect={(iso) => {
                    updateDraft({ fecha_evento: iso || undefined });
                    if (iso) setCalendarOpen(false);
                  }}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="hora_inicio">Hora de inicio</Label>
              <Input
                id="hora_inicio"
                type="time"
                value={draft.hora_inicio ?? ""}
                onChange={(e) => updateDraft({ hora_inicio: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="hora_termino">Hora de término</Label>
              <Input
                id="hora_termino"
                type="time"
                value={draft.hora_termino ?? ""}
                onChange={(e) => updateDraft({ hora_termino: e.target.value })}
              />
            </div>
          </div>
          <p className="text-xs text-muted-foreground -mt-2">
            El evento debe terminar a la hora indicada; extenderse tiene un cobro adicional.
          </p>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lugar">Nombre o dirección del venue</Label>
            <Input
              id="lugar"
              placeholder="Ej: Centro de Eventos El Sauce, Santiago"
              value={draft.lugar_evento ?? ""}
              onChange={(e) => updateDraft({ lugar_evento: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Región</Label>
              <Combobox
                options={REGION_OPTIONS}
                value={REGION_FIJA}
                placeholder="Región"
                searchPlaceholder="Buscar región..."
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Provincia</Label>
              <Combobox
                options={PROVINCIA_OPTIONS}
                value={draft.provincia}
                onValueChange={handleProvinciaChange}
                placeholder="Provincia"
                searchPlaceholder="Buscar provincia..."
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Comuna</Label>
              <Combobox
                options={comunaOptions}
                value={draft.comuna}
                onValueChange={handleComunaChange}
                placeholder="Comuna"
                searchPlaceholder="Buscar comuna..."
                disabled={!draft.provincia}
              />
            </div>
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
            src="/images/cotizador-fecha-lugar-v2.png"
            alt="Mesa de evento decorada con flores en tonos naranjos y dorados, iluminada con luces cálidas al atardecer"
            fill
            sizes="(min-width: 768px) 40vw, 0px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6">
            <p className="font-heading text-lg text-white">Cada detalle cuenta</p>
            <p className="text-sm text-white/80 mt-1">
              Desde la fecha hasta el último rincón del lugar, lo planificamos contigo.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
