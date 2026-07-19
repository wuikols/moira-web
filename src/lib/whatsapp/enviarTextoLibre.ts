const GRAPH_API_VERSION = "v21.0";

export type ResultadoEnvioTexto =
  | { ok: true; waMessageId?: string }
  | { ok: false; error: string };

/**
 * Manda un mensaje de texto libre de WhatsApp (dentro de la ventana de 24h).
 * Nunca lanza excepciones: cualquier fallo se devuelve como { ok: false, error }.
 */
export async function enviarTextoLibre(telefono: string, texto: string): Promise<ResultadoEnvioTexto> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      error: "Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno",
    };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: telefono,
          type: "text",
          text: { body: texto },
        }),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error?.message ?? "No se pudo enviar el mensaje" };
    }
    return { ok: true, waMessageId: data?.messages?.[0]?.id };
  } catch (err) {
    console.error("Error llamando a la API de WhatsApp:", err);
    return { ok: false, error: "No se pudo enviar el mensaje" };
  }
}
