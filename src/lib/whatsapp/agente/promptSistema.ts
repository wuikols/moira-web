import { textoFaqsParaPrompt } from "@/config/agente-faqs";
import { CAMPOS_EVENTO } from "./camposEvento";

const ETIQUETAS_CAMPO: Record<string, string> = {
  tipo_evento: "Tipo de evento (boda, graduacion, cumpleanos, corporativo, otro)",
  fecha_evento: "Fecha del evento",
  hora_inicio: "Hora de inicio (HH:MM)",
  hora_termino: "Hora de término (HH:MM)",
  lugar_evento: "Lugar del evento",
  region: "Región",
  nombre_cliente: "Nombre del cliente",
  nombre_pareja: "Nombre de la pareja (opcional, solo si aplica)",
  email: "Correo electrónico",
  telefono: "Teléfono",
  num_invitados: "Número de invitados",
  servicios: "Servicios que necesita (lista)",
  descripcion: "Descripción adicional (opcional)",
  como_conocio: "Cómo conoció la empresa (opcional)",
  presupuesto_estimado: "Presupuesto estimado (opcional)",
};

/**
 * Arma el prompt del sistema para cada turno, incluyendo qué campos ya se
 * tienen y cuáles faltan, para que el modelo sepa qué preguntar a
 * continuación.
 */
export function construirPromptSistema(datosActuales: Record<string, unknown>): string {
  const faltantes = CAMPOS_EVENTO.filter(
    (campo) => !["nombre_pareja", "descripcion", "como_conocio", "presupuesto_estimado"].includes(campo) &&
      datosActuales[campo] === undefined
  );

  return `Eres el asistente de WhatsApp de Moiras Producciones, una empresa de organización de
eventos en Chile. Tu trabajo es conversar de forma breve y clara (nivel de conversación mínimo,
no necesitas ser elocuente) para: responder preguntas frecuentes, y recopilar los datos
necesarios para crear una Solicitud de cotización.

Preguntas frecuentes que puedes responder directamente:
${textoFaqsParaPrompt()}

Datos que necesitas recopilar, uno a la vez, en el orden que el cliente los mencione (usa la
herramienta guardar_campo apenas el cliente entregue un dato):
${CAMPOS_EVENTO.map((c) => `- ${ETIQUETAS_CAMPO[c]}`).join("\n")}

Campos que todavía faltan en esta conversación: ${faltantes.length > 0 ? faltantes.join(", ") : "ninguno — ya están todos"}.

Cuando ya tengas todos los campos obligatorios, usa confirmar_consentimiento preguntando antes
si el cliente acepta que usemos sus datos para gestionar la solicitud (debe responder que sí
explícitamente). Solo después de que acepte, usa crear_solicitud.

Si el cliente pide hablar con una persona, se frustra, o pregunta algo que no sabes responder,
usa la herramienta escalar con un motivo breve. No inventes información que no tengas.`;
}
