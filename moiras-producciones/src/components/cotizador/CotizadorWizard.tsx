"use client";

import { useState, useEffect } from "react";
import { sileo } from "sileo";
import { CircleCheck } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { CotizadorDraft } from "@/types";
import Step1TipoEvento from "./steps/Step1TipoEvento";
import Step2FechaLugar from "./steps/Step2FechaLugar";
import Step3DatosCliente from "./steps/Step3DatosCliente";
import Step4Invitados from "./steps/Step4Invitados";
import Step5Servicios from "./steps/Step5Servicios";
import Step6Descripcion from "./steps/Step6Descripcion";
import Step7ComoNosConocio from "./steps/Step7ComoNosConocio";
import Step8Presupuesto from "./steps/Step8Presupuesto";

const TOTAL_STEPS = 8;
const STORAGE_KEY = "cotizador_draft";

const STEP_TITLES = [
  "Tipo de evento",
  "Fecha y lugar",
  "Tus datos",
  "Invitados",
  "Servicios",
  "Descripción",
  "¿Cómo nos conociste?",
  "Presupuesto",
];

export default function CotizadorWizard() {
  const [paso, setPaso] = useState(1);
  const [draft, setDraft] = useState<CotizadorDraft>({});
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sitioWeb, setSitioWeb] = useState(""); // honeypot anti-spam
  const [turnstileToken, setTurnstileToken] = useState("");

  // Cargar draft de localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setDraft(JSON.parse(saved));
    } catch {}
  }, []);

  // Guardar draft al cambiar
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {}
  }, [draft]);

  function updateDraft(updates: Partial<CotizadorDraft>) {
    setDraft((prev) => ({ ...prev, ...updates }));
  }

  function next() {
    setPaso((p) => Math.min(p + 1, TOTAL_STEPS));
  }

  function prev() {
    setPaso((p) => Math.max(p - 1, 1));
  }

  async function handleSubmit() {
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/cotizaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, sitio_web: sitioWeb, turnstile_token: turnstileToken }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Error al enviar");
      }
      localStorage.removeItem(STORAGE_KEY);
      setEnviado(true);
      sileo.success({
        title: "Solicitud enviada",
        description: "Te contactaremos con una cotización dentro de 48 horas hábiles.",
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Error al enviar la cotización";
      setError(message);
      sileo.error({ title: "No pudimos enviar tu cotización", description: message });
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div className="bg-card rounded-xl border border-border p-10 text-center shadow-sm">
        <CircleCheck className="h-10 w-10 mx-auto mb-4 text-success" />
        <h2 className="font-heading text-2xl text-foreground mb-3">
          Solicitud recibida
        </h2>
        <p className="text-muted-foreground mb-2">
          Gracias, <strong>{draft.nombre_cliente}</strong>. Hemos recibido tu
          solicitud y te responderemos dentro de 48 horas hábiles al correo{" "}
          <strong>{draft.email}</strong>.
        </p>
        <p className="text-sm text-muted-foreground">
          También puedes escribirnos por WhatsApp si tienes alguna pregunta.
        </p>
      </div>
    );
  }

  const stepProps = { draft, updateDraft, onNext: next, onPrev: prev };

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
      {/* Honeypot anti-spam: invisible para personas, tentador para bots */}
      <input
        type="text"
        name="sitio_web"
        value={sitioWeb}
        onChange={(e) => setSitioWeb(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] w-px h-px opacity-0"
      />

      {/* Header progreso */}
      <div className="px-6 pt-6 pb-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Paso {paso} de {TOTAL_STEPS}
          </span>
          <span className="text-xs text-muted-foreground">
            {STEP_TITLES[paso - 1]}
          </span>
        </div>
        <Progress value={(paso / TOTAL_STEPS) * 100} locale="es-CL" className="h-1.5" />
      </div>

      {/* Contenido del paso */}
      <div className="p-6 md:p-8 min-h-[340px]">
        {paso === 1 && <Step1TipoEvento {...stepProps} />}
        {paso === 2 && <Step2FechaLugar {...stepProps} />}
        {paso === 3 && <Step3DatosCliente {...stepProps} />}
        {paso === 4 && <Step4Invitados {...stepProps} />}
        {paso === 5 && <Step5Servicios {...stepProps} />}
        {paso === 6 && <Step6Descripcion {...stepProps} />}
        {paso === 7 && <Step7ComoNosConocio {...stepProps} />}
        {paso === 8 && (
          <Step8Presupuesto
            {...stepProps}
            onSubmit={handleSubmit}
            enviando={enviando}
            error={error}
            turnstileToken={turnstileToken}
            onTurnstileVerify={setTurnstileToken}
          />
        )}
      </div>
    </div>
  );
}
