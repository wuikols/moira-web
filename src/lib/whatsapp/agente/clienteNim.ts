import OpenAI from "openai";

const MODELO_NIM = "openai/gpt-4.1-mini";

const HERRAMIENTAS_MODELO = [
  {
    type: "function" as const,
    function: {
      name: "guardar_campo",
      description: "Guarda un dato del evento que el cliente ya entregó.",
      parameters: {
        type: "object",
        properties: {
          nombre: {
            type: "string",
            enum: [
              "tipo_evento", "fecha_evento", "hora_inicio", "hora_termino", "lugar_evento",
              "region", "nombre_cliente", "nombre_pareja", "email", "telefono",
              "num_invitados", "servicios", "descripcion", "como_conocio", "presupuesto_estimado",
              "rut", "razon_social", "giro", "direccion_cliente",
            ],
          },
          valor: { type: "string" },
        },
        required: ["nombre", "valor"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "confirmar_consentimiento",
      description: "Registra si el cliente aceptó o no el uso de sus datos para gestionar la solicitud.",
      parameters: {
        type: "object",
        properties: { acepta: { type: "boolean" } },
        required: ["acepta"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "escalar",
      description: "Pasa la conversación a un humano del equipo cuando el cliente lo pide, se frustra, o pregunta algo fuera de tu alcance.",
      parameters: {
        type: "object",
        properties: { motivo: { type: "string" } },
        required: ["motivo"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "crear_solicitud",
      description: "Crea la solicitud del evento una vez que ya tienes todos los datos y el cliente confirmó el consentimiento.",
      parameters: { type: "object", properties: {} },
    },
  },
];

export interface ToolCallModelo {
  id: string;
  nombre: string;
  argumentos: Record<string, unknown>;
}

export interface RespuestaModelo {
  ok: boolean;
  contenido?: string;
  toolCalls?: ToolCallModelo[];
}

type MensajeModelo = OpenAI.Chat.Completions.ChatCompletionMessageParam;

/**
 * Llama al modelo de texto (OpenRouter, gpt-4o-mini) con las 4 herramientas del
 * bot disponibles. Se migró de NVIDIA NIM (Nemotron Ultra) porque su latencia
 * en capa gratuita rondaba los 3s solo de llamada — con el resto del pipeline
 * el bot tardaba demasiado en responder por WhatsApp. Nunca lanza excepciones:
 * cualquier error de red o de la API se devuelve como { ok: false }.
 */
export async function llamarModeloConHerramientas(
  mensajes: MensajeModelo[]
): Promise<RespuestaModelo> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("Falta OPENROUTER_API_KEY en las variables de entorno");
    return { ok: false };
  }

  const cliente = new OpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1", timeout: 15_000 });

  try {
    const respuesta = await cliente.chat.completions.create({
      model: MODELO_NIM,
      messages: mensajes,
      tools: HERRAMIENTAS_MODELO,
      temperature: 0.3,
      // 500 y no 200: cuando el cliente menciona varios datos en un solo mensaje
      // (ej. "pantalla, luces, DJ y música") el modelo necesita presupuesto para
      // varias llamadas a guardar_campo Y la respuesta de texto en el mismo turno.
      // Con 200 se truncaba a mitad de un tool call — el JSON quedaba incompleto,
      // el dato nunca se guardaba (aunque el modelo ya le hubiera dicho al cliente
      // "anotado"), y a veces no quedaba presupuesto ni para el texto de respuesta,
      // dejando al bot en silencio ese turno.
      max_tokens: 500,
    });

    const mensaje = respuesta.choices[0]?.message;
    if (!mensaje) return { ok: false };

    const toolCalls: ToolCallModelo[] = (mensaje.tool_calls ?? [])
      .filter((tc) => tc.type === "function")
      .map((tc) => {
        let argumentos: Record<string, unknown> = {};
        try {
          argumentos = JSON.parse(tc.function.arguments);
        } catch {
          argumentos = {};
        }
        return { id: tc.id, nombre: tc.function.name, argumentos };
      });

    return { ok: true, contenido: mensaje.content ?? undefined, toolCalls };
  } catch (err) {
    console.error("Error llamando al modelo de NVIDIA NIM:", err);
    return { ok: false };
  }
}

/**
 * Segundo turno del tool-calling: se llama después de ejecutar las herramientas
 * y devolverle al modelo su resultado (mensajes role "tool"), para que redacte
 * la respuesta en texto natural que sí se le manda al cliente. tool_choice
 * "none" fuerza texto — ya ejecutamos lo que pidió, no debe volver a llamar nada.
 */
export async function llamarModeloRespuestaFinal(
  mensajes: MensajeModelo[]
): Promise<{ ok: boolean; contenido?: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("Falta OPENROUTER_API_KEY en las variables de entorno");
    return { ok: false };
  }

  const cliente = new OpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1", timeout: 15_000 });

  try {
    const respuesta = await cliente.chat.completions.create({
      model: MODELO_NIM,
      messages: mensajes,
      tools: HERRAMIENTAS_MODELO,
      tool_choice: "none",
      temperature: 0.3,
      max_tokens: 300,
    });

    const contenido = respuesta.choices[0]?.message?.content;
    return contenido ? { ok: true, contenido } : { ok: false };
  } catch (err) {
    console.error("Error llamando al modelo (respuesta final):", err);
    return { ok: false };
  }
}
