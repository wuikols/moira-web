import OpenAI from "openai";

const MODELO_VISION = "llama-3.2-90b-vision-preview";

/**
 * Describe una imagen (o el primer fotograma de un video) usando Groq
 * (capa gratuita, API compatible con OpenAI). Nunca lanza: cualquier fallo
 * se devuelve como { ok: false }.
 */
export async function describirImagen(
  imagenBuffer: Buffer,
  mimeType: string
): Promise<{ ok: boolean; descripcion?: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("Falta GROQ_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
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
