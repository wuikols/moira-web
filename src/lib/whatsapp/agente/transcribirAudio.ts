import OpenAI from "openai";
import { toFile } from "openai/uploads";

const MODELO_WHISPER = "whisper-large-v3-turbo";

/**
 * Transcribe un audio de WhatsApp a texto usando Groq (capa gratuita,
 * API compatible con OpenAI). Nunca lanza: cualquier fallo se devuelve como
 * { ok: false }.
 */
export async function transcribirAudio(
  audioBuffer: ArrayBuffer,
  mimeType: string
): Promise<{ ok: boolean; texto?: string }> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error("Falta GROQ_API_KEY en las variables de entorno");
    return { ok: false };
  }

  try {
    const cliente = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
    const extension = mimeType.split("/")[1]?.split(";")[0] ?? "ogg";
    const archivo = await toFile(Buffer.from(audioBuffer), `audio.${extension}`);

    const resultado = await cliente.audio.transcriptions.create({
      file: archivo,
      model: MODELO_WHISPER,
      language: "es",
    });

    return { ok: true, texto: resultado.text };
  } catch (err) {
    console.error("Error transcribiendo audio de WhatsApp:", err);
    return { ok: false };
  }
}
