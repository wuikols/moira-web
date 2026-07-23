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
  {
    pregunta: "¿Qué tipos de eventos organizan?",
    respuesta: "Bodas, graduaciones, cumpleaños y eventos corporativos. Si el tuyo es otro tipo, cuéntame igual y vemos si podemos ayudarte.",
  },
  {
    pregunta: "¿Atienden fines de semana?",
    respuesta:
      "Los eventos se realizan cualquier día de la semana, incluidos fines de semana. El equipo de atención (para responder mensajes y coordinar) trabaja de lunes a viernes.",
  },
  {
    pregunta: "¿Qué pasa si el evento se extiende más del horario contratado?",
    respuesta: "Se cobra un adicional por el tiempo extra. El horario de inicio y término queda definido en tu solicitud.",
  },
  {
    pregunta: "¿Cómo firmo el contrato?",
    respuesta:
      "Todo es electrónico: te enviamos el contrato con un enlace, confirmas tus datos y firmas con un código que llega a tu correo. No necesitas imprimir nada ni firmar en persona.",
  },
  {
    pregunta: "¿Qué medios de pago aceptan?",
    respuesta: "Transferencia bancaria y tarjetas de crédito o débito.",
  },
  {
    pregunta: "¿Cómo funciona el pago del evento (cuotas, anticipo)?",
    respuesta:
      "Los montos y plazos de pago se acuerdan caso a caso con tu ejecutivo según el evento — no es un esquema fijo para todos. Una vez armada tu cotización, te detallamos cómo queda.",
  },
  {
    pregunta: "¿Qué pasa si necesito cancelar o cambiar la fecha de mi evento?",
    respuesta:
      "El contrato que firmas define las condiciones de cancelación y las retenciones que aplican. Ante cualquier duda específica, tu ejecutivo o el texto del contrato son la referencia más confiable — evito darte un número aquí para no confundirte con algo que no sea exacto.",
  },
  {
    pregunta: "¿Puedo visitar el lugar antes de confirmar?",
    respuesta:
      "La visita técnica al lugar se coordina directamente con el proveedor del recinto. Cuéntame si ya tienes lugar elegido o si necesitas que te ayudemos a buscar uno.",
  },
  {
    pregunta: "¿Con cuánta anticipación debo reservar?",
    respuesta: "Recomendamos gestionar tu evento con al menos 2 semanas de anticipación.",
  },
];

/** Arma el bloque de texto con todas las FAQs para incluir en el prompt del sistema. */
export function textoFaqsParaPrompt(): string {
  return FAQS_AGENTE.map((f, i) => `${i + 1}. ${f.pregunta}\n   ${f.respuesta}`).join("\n\n");
}
