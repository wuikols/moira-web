import OpenAI from "openai";

const MODELO_VISION = "nvidia/llama-3.1-nemotron-nano-vl-8b-v1";

/**
 * Describe una imagen (o el primer fotograma de un video) usando NVIDIA NIM
 * (capa gratuita, API compatible con OpenAI). Groq descontinuó su modelo de
 * visión gratuito y no tiene reemplazo disponible en esta cuenta — NIM sí
 * ofrece uno (confirmado funcionando). Nunca lanza: cualquier fallo se
 * devuelve como { ok: false }.
 */
export async function describirImagen(
  imagenBuffer: Buffer,
  mimeType: string
): Promise<{ ok: boolean; descripcion?: string }> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY;
  if (!apiKey) {
    console.error("Falta NVIDIA_NIM_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://integrate.api.nvidia.com/v1" });
    const base64 = imagenBuffer.toString("base64");

    const respuesta = await cliente.chat.completions.create({
      model: MODELO_VISION,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Describe brevemente qué se ve en esta imagen, en español, en una frase. Es un mensaje de un cliente de una empresa de eventos.",
            },
            { type: "image_url", image_url: { url: `data:${mimeType};base64,${base64}` } },
          ],
        },
      ],
      max_tokens: 150,
    });

    const descripcion = respuesta.choices[0]?.message?.content;
    if (!descripcion) return { ok: false };
    return { ok: true, descripcion };
  } catch (err) {
    console.error("Error describiendo imagen de WhatsApp:", err);
    return { ok: false };
  }
}
