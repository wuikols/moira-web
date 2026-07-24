import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { construirPromptSistema } from "@/lib/whatsapp/agente/promptSistema";
import { llamarModeloRespuestaFinal } from "@/lib/whatsapp/agente/clienteNim";
import { enviarYGuardarMensajeBot } from "@/lib/whatsapp/agente/responder";
import type OpenAI from "openai";

const HORAS_ANTES_DE_RECORDAR = 3;
const INSTRUCCION_RECORDATORIO =
  "[SISTEMA]: El cliente no ha respondido en un rato. Escríbele un mensaje breve y cálido para " +
  "retomar la conversación — no reinicies el saludo, ve directo a recordarle con cariño cuál era " +
  "el dato o la pregunta que quedó pendiente según lo que ya sabes de él. No repitas todo lo " +
  "anterior, solo el siguiente paso.";

/**
 * Cron (cada 30 min, ver vercel.json): les recuerda la pregunta pendiente a los
 * clientes que dejaron de responderle al bot hace más de HORAS_ANTES_DE_RECORDAR,
 * una sola vez por intento (bot_recordatorio_enviado_en evita repetirlo en cada
 * corrida del cron). El cierre silencioso a las 24h ya lo hace
 * limpiarDatosBotSiInactivo() de forma perezosa, cuando el cliente vuelve a
 * escribir — no hace falta otro mecanismo acá para eso.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const admin = createAdminClient();
  const limite = new Date(Date.now() - HORAS_ANTES_DE_RECORDAR * 60 * 60 * 1000).toISOString();

  const { data: conversaciones, error } = await admin
    .from("whatsapp_conversaciones")
    .select("id, telefono_cliente, bot_datos_recopilados")
    .eq("modo", "agente_ia")
    .is("bot_recordatorio_enviado_en", null)
    .not("bot_datos_recopilados", "eq", "{}")
    .lte("ultima_entrada_cliente_en", limite);

  if (error) {
    console.error("Error buscando conversaciones para recordatorio de WhatsApp:", error);
    return NextResponse.json({ error: "Error de base de datos" }, { status: 500 });
  }

  let enviados = 0;

  for (const conversacion of conversaciones ?? []) {
    try {
      const datosActuales = (conversacion.bot_datos_recopilados ?? {}) as Record<string, unknown>;

      const mensajes: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        { role: "system", content: construirPromptSistema(datosActuales, false, conversacion.telefono_cliente) },
        { role: "user", content: INSTRUCCION_RECORDATORIO },
      ];

      const respuesta = await llamarModeloRespuestaFinal(mensajes);
      if (!respuesta.ok || !respuesta.contenido) continue;

      await enviarYGuardarMensajeBot(admin, conversacion.id, conversacion.telefono_cliente, respuesta.contenido);
      await admin
        .from("whatsapp_conversaciones")
        .update({ bot_recordatorio_enviado_en: new Date().toISOString() })
        .eq("id", conversacion.id);

      enviados++;
    } catch (err) {
      console.error(`Error mandando recordatorio a la conversación ${conversacion.id}:`, err);
    }
  }

  return NextResponse.json({ revisadas: conversaciones?.length ?? 0, enviados });
}
