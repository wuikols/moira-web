import { SERVICIOS } from "./servicios";

export interface FaqAgente {
  pregunta: string;
  respuesta: string;
}

/** Preguntas frecuentes que el bot puede responder directamente. */
export const FAQS_AGENTE: FaqAgente[] = [
  {
    pregunta: "¿Cuánto cuesta un evento?",
    respuesta:
      "No manejamos precios estimados — cada evento se cotiza según sus propias características " +
      "(tipo, invitados, servicios, fecha). Te voy a pedir algunos datos y luego un ejecutivo te " +
      "confirma el presupuesto exacto.",
  },
  {
    pregunta: "¿En qué zonas trabajan?",
    respuesta:
      "Por ahora trabajamos en la Región Metropolitana, con posibilidad de evaluar eventos en " +
      "otras regiones caso a caso. Cuéntame la comuna o ciudad de tu evento y confirmamos cobertura.",
  },
  {
    pregunta: "¿Cuánto se demoran en responder una cotización?",
    respuesta: "Una vez que tengamos todos los datos de tu evento, un ejecutivo te contacta dentro de 48 horas hábiles con el presupuesto.",
  },
  {
    pregunta: "¿Qué servicios ofrecen?",
    respuesta:
      "Ofrecemos: " +
      SERVICIOS.map((s) => s.titulo).join(", ") +
      ". Cuéntame cuáles necesitas para tu evento.",
  },
];

/** Arma el bloque de texto con todas las FAQs para incluir en el prompt del sistema. */
export function textoFaqsParaPrompt(): string {
  return FAQS_AGENTE.map((f, i) => `${i + 1}. ${f.pregunta}\n   ${f.respuesta}`).join("\n\n");
}
