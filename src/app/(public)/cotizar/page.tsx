import type { Metadata } from "next";
import CotizadorWizard from "@/components/cotizador/CotizadorWizard";

export const metadata: Metadata = {
  title: "Cotizar evento",
  description:
    "Solicita una cotización personalizada para tu boda o evento. Proceso rápido y sin compromiso.",
};

export default function CotizarPage() {
  return (
    <section className="py-12 md:py-16 bg-background min-h-[100dvh]">
      <div className="container-site max-w-2xl">
        <div className="text-center mb-10">
          <h1 className="font-heading text-3xl md:text-4xl text-foreground mb-3">
            Cotiza tu evento
          </h1>
          <p className="text-muted-foreground">
            Completa el formulario en pocos minutos y te enviamos una propuesta
            personalizada dentro de 48 horas hábiles.
          </p>
        </div>

        <CotizadorWizard />
      </div>
    </section>
  );
}
