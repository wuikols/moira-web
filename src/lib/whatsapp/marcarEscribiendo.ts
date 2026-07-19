const GRAPH_API_VERSION = "v21.0";

/**
 * Marca un mensaje entrante como leído y activa el indicador de
 * "escribiendo..." en WhatsApp del lado del cliente. Documentado en
 * https://developers.facebook.com/docs/whatsapp/cloud-api/typing-indicators —
 * desaparece cuando mandamos la respuesta real o a los 25 segundos, lo que
 * pase primero. Nunca lanza: es un best-effort que no debe frenar el turno
 * del bot si falla.
 */
export async function marcarLeidoYEscribiendo(waMessageId: string): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return;

  try {
    await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        status: "read",
        message_id: waMessageId,
        typing_indicator: { type: "text" },
      }),
    });
  } catch (err) {
    console.error("Error activando el indicador de escribiendo de WhatsApp:", err);
  }
}
