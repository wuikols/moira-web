"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import SelectorUbicacionChile, { derivarUbicacion } from "./SelectorUbicacionChile";
import { SERVICIOS } from "@/config/servicios";
import { cn, formatTelefonoCL, isValidTelefonoCL, isValidEmail } from "@/lib/utils";
import type { EventoTipo } from "@/types";

const TIPOS_EVENTO: { valor: EventoTipo; label: string }[] = [
  { valor: "boda", label: "Boda" },
  { valor: "graduacion", label: "Graduación" },
  { valor: "cumpleanos", label: "Cumpleaños" },
  { valor: "corporativo", label: "Corporativo" },
  { valor: "otro", label: "Otro" },
];

export interface CotizacionCampos {
  tipo_evento: EventoTipo;
  fecha_evento: string;
  hora_inicio: string;
  hora_termino: string;
  lugar_evento: string;
  comuna: string;
  region: string;
  nombre_cliente: string;
  nombre_pareja: string;
  email: string;
  telefono: string;
  num_invitados: string;
  servicios: string[];
  descripcion: string;
  como_conocio: string;
  presupuesto_estimado: string;
}

export const CAMPOS_VACIOS: CotizacionCampos = {
  tipo_evento: "boda",
  fecha_evento: "",
  hora_inicio: "",
  hora_termino: "",
  lugar_evento: "",
  comuna: "",
  region: "",
  nombre_cliente: "",
  nombre_pareja: "",
  email: "",
  telefono: "",
  num_invitados: "",
  servicios: [],
  descripcion: "",
  como_conocio: "",
  presupuesto_estimado: "",
};

/** true si los campos obligatorios están completos y con formato válido. */
export function camposValidos(c: CotizacionCampos): boolean {
  return !!(
    c.tipo_evento &&
    c.fecha_evento &&
    c.hora_inicio &&
    c.hora_termino &&
    c.lugar_evento &&
    c.region &&
    c.nombre_cliente.trim() &&
    c.email.trim() &&
    isValidEmail(c.email) &&
    c.telefono.trim() &&
    isValidTelefonoCL(c.telefono) &&
    c.num_invitados &&
    Number(c.num_invitados) > 0 &&
    c.servicios.length > 0
  );
}

export default function CotizacionCamposForm({
  value,
  onChange,
}: {
  value: CotizacionCampos;
  onChange: (u: Partial<CotizacionCampos>) => void;
}) {
  const [emailTouched, setEmailTouched] = useState(false);
  const [telefonoTouched, setTelefonoTouched] = useState(false);
  const emailValido = !value.email || isValidEmail(value.email);
  const telefonoValido = !value.telefono || isValidTelefonoCL(value.telefono);

  function handleComunaChange(comuna: string) {
    const { region } = derivarUbicacion(comuna);
    onChange({ comuna, region: comuna ? `${comuna}, ${region}` : "" });
  }

  function toggleServicio(slug: string) {
    const nuevo = value.servicios.includes(slug)
      ? value.servicios.filter((s) => s !== slug)
      : [...value.servicios, slug];
    onChange({ servicios: nuevo });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Tipo de evento</Label>
          <Select value={value.tipo_evento} onValueChange={(v) => v && onChange({ tipo_evento: v as EventoTipo })}>
            <SelectTrigger className="w-full">
              <SelectValue>{(v: EventoTipo) => TIPOS_EVENTO.find((t) => t.valor === v)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {TIPOS_EVENTO.map((t) => (
                <SelectItem key={t.valor} value={t.valor}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-fecha">Fecha del evento</Label>
          <Input
            id="cc-fecha"
            type="date"
            value={value.fecha_evento}
            onChange={(e) => onChange({ fecha_evento: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-hora-inicio">Hora de inicio</Label>
          <Input
            id="cc-hora-inicio"
            type="time"
            value={value.hora_inicio}
            onChange={(e) => onChange({ hora_inicio: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-hora-termino">Hora de término</Label>
          <Input
            id="cc-hora-termino"
            type="time"
            value={value.hora_termino}
            onChange={(e) => onChange({ hora_termino: e.target.value })}
          />
        </div>
      </div>

      <SelectorUbicacionChile comuna={value.comuna} onChange={handleComunaChange} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-lugar">Nombre o dirección del venue</Label>
        <Input
          id="cc-lugar"
          value={value.lugar_evento}
          onChange={(e) => onChange({ lugar_evento: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-nombre">Nombre del cliente</Label>
          <Input
            id="cc-nombre"
            value={value.nombre_cliente}
            onChange={(e) => onChange({ nombre_cliente: e.target.value.toUpperCase() })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-pareja">Nombre de la pareja (opcional)</Label>
          <Input
            id="cc-pareja"
            value={value.nombre_pareja}
            onChange={(e) => onChange({ nombre_pareja: e.target.value.toUpperCase() })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-email">Email</Label>
          <Input
            id="cc-email"
            type="email"
            value={value.email}
            onChange={(e) => onChange({ email: e.target.value })}
            onBlur={() => setEmailTouched(true)}
            aria-invalid={emailTouched && !emailValido}
          />
          {emailTouched && !emailValido && (
            <span className="text-xs text-destructive">Ingresa un correo válido, con @ y dominio.</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-telefono">Teléfono</Label>
          <Input
            id="cc-telefono"
            type="tel"
            placeholder="+56 9 1234 5678"
            value={value.telefono}
            onChange={(e) => onChange({ telefono: formatTelefonoCL(e.target.value) })}
            onBlur={() => setTelefonoTouched(true)}
            aria-invalid={telefonoTouched && !telefonoValido}
          />
          {telefonoTouched && !telefonoValido && (
            <span className="text-xs text-destructive">Ingresa un teléfono chileno completo, ej: +56 9 1234 5678.</span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-invitados">Número de invitados</Label>
        <Input
          id="cc-invitados"
          type="number"
          min={1}
          value={value.num_invitados}
          onChange={(e) => onChange({ num_invitados: e.target.value })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Servicios</Label>
        <div className="flex flex-wrap gap-2">
          {SERVICIOS.map((s) => {
            const isSelected = value.servicios.includes(s.slug);
            return (
              <button
                key={s.slug}
                type="button"
                onClick={() => toggleServicio(s.slug)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium border transition-colors",
                  isSelected
                    ? "bg-primary text-white border-primary"
                    : "bg-muted text-muted-foreground border-border hover:border-primary/40"
                )}
              >
                {s.titulo}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-descripcion">Descripción</Label>
        <Textarea
          id="cc-descripcion"
          rows={3}
          value={value.descripcion}
          onChange={(e) => onChange({ descripcion: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-como-conocio">Cómo nos conoció</Label>
          <Input
            id="cc-como-conocio"
            value={value.como_conocio}
            onChange={(e) => onChange({ como_conocio: e.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-presupuesto">Presupuesto estimado</Label>
          <Input
            id="cc-presupuesto"
            value={value.presupuesto_estimado}
            onChange={(e) => onChange({ presupuesto_estimado: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
