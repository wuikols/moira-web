import OpenAI from "openai";

const MODELO_VISION = "openai/gpt-4.1-mini";

/**
 * Describe una imagen (o el primer fotograma de un video) usando OpenRouter
 * (mismo proveedor y key que el texto — gpt-4o-mini es multimodal). Antes
 * pasó por Groq (descontinuó su modelo de visión gratuito) y por NVIDIA NIM
 * (funcionaba pero sumaba un tercer proveedor distinto sin necesidad). Nunca
 * lanza: cualquier fallo se devuelve como { ok: false }.
 */
export async function describirImagen(
  imagenBuffer: Buffer,
  mimeType: string
): Promise<{ ok: boolean; descripcion?: string }> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("Falta OPENROUTER_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://openrouter.ai/api/v1", timeout: 15_000 });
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
