const GRAPH_API_VERSION = "v21.0";

export type ResultadoEnvioWhatsapp =
  | { ok: true; waMessageId?: string }
  | { ok: false; error: string };

/**
 * Manda un mensaje de WhatsApp usando una plantilla pre-aprobada por Meta.
 * Nunca lanza excepciones: cualquier fallo (credenciales faltantes, error
 * de red, rechazo de la API) se devuelve como { ok: false, error }.
 */
export async function enviarPlantillaWhatsapp(
  telefono: string,
  nombrePlantilla: string,
  idiomaPlantilla: string,
  variables: string[]
): Promise<ResultadoEnvioWhatsapp> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      error: "Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno",
    };
  }

  const metaBody = {
    messaging_product: "whatsapp",
    to: telefono,
    type: "template",
    template: {
      name: nombrePlantilla,
      language: { code: idiomaPlantilla },
      ...(variables.length
        ? {
            components: [
              {
                type: "body",
                parameters: variables.map((texto) => ({ type: "text", text: texto })),
              },
            ],
          }
        : {}),
    },
  };

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(metaBody),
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
