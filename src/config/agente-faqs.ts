export interface FaqAgente {
  pregunta: string;
  respuesta: string;
}

/**
 * Preguntas frecuentes que el bot puede responder directamente. Contenido de
 * partida — reemplazar con la información real de la empresa antes de
 * activar el bot en producción.
 */
export const FAQS_AGENTE: FaqAgente[] = [
  {
    pregunta: "¿Cuánto cuesta un evento?",
    respuesta:
      "El precio depende del tipo de evento, la cantidad de invitados y los servicios que " +
      "necesites. Para darte un número real necesitamos algunos datos — te los voy a pedir " +
      "a continuación y luego un ejecutivo te confirma el presupuesto exacto.",
  },
  {
    pregunta: "¿En qué zonas trabajan?",
    respuesta: "Trabajamos principalmente en la Región Metropolitana. Cuéntame la comuna de tu evento y confirmamos cobertura.",
  },
  {
    pregunta: "¿Cuánto se demoran en responder una cotización?",
    respuesta: "Una vez que tengamos todos los datos de tu evento, un ejecutivo te contacta dentro de 48 horas hábiles con el presupuesto.",
  },
  {
    pregunta: "¿Qué servicios ofrecen?",
    respuesta: "Ofrecemos organización integral de eventos: producción, animación, banquetería, decoración y más, según el tipo de evento.",
  },
];

/** Arma el bloque de texto con todas las FAQs para incluir en el prompt del sistema. */
export function textoFaqsParaPrompt(): string {
  return FAQS_AGENTE.map((f, i) => `${i + 1}. ${f.pregunta}\n   ${f.respuesta}`).join("\n\n");
}
