import OpenAI from "openai";

const MODELO_NIM = "nvidia/nemotron-3-ultra-550b-a55b";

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
  nombre: string;
  argumentos: Record<string, unknown>;
}

export interface RespuestaModelo {
  ok: boolean;
  contenido?: string;
  toolCalls?: ToolCallModelo[];
}

/**
 * Llama al modelo de NVIDIA NIM con las 4 herramientas del bot disponibles.
 * Nunca lanza excepciones: cualquier error de red o de la API se devuelve
 * como { ok: false }.
 */
export async function llamarModeloConHerramientas(
  mensajes: Array<{ role: "system" | "user" | "assistant"; content: string }>
): Promise<RespuestaModelo> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    console.error("Falta NVIDIA_NIM_API_KEY en las variables de entorno");
    return { ok: false };
  }

  const cliente = new OpenAI({ apiKey, baseURL: "https://integrate.api.nvidia.com/v1" });

  try {
    const respuesta = await cliente.chat.completions.create({
      model: MODELO_NIM,
      messages: mensajes,
      tools: HERRAMIENTAS_MODELO,
      // Nemotron Ultra razona (chain-of-thought) por defecto — lo apagamos porque
      // agrega varios segundos por turno y este bot solo necesita triaje simple.
      // @ts-expect-error -- parámetro específico de NVIDIA NIM, no está en el tipo de OpenAI
      chat_template_kwargs: { enable_thinking: false },
      temperature: 0.3,
      // Respuesta corta a propósito: sin streaming, cada token extra suma latencia
      // directa a lo que espera el cliente por WhatsApp.
      max_tokens: 200,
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
        return { nombre: tc.function.name, argumentos };
      });

    return { ok: true, contenido: mensaje.content ?? undefined, toolCalls };
  } catch (err) {
    console.error("Error llamando al modelo de NVIDIA NIM:", err);
    return { ok: false };
  }
}
