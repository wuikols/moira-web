import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/server";
import { coincideEscalamiento } from "@/config/agente-escalamiento";
import { construirPromptSistema } from "./promptSistema";
import { llamarModeloConHerramientas } from "./clienteNim";
import { transcribirAudio } from "./transcribirAudio";
import { describirImagen } from "./describirImagen";
import { extraerPrimerFotograma } from "./extraerFotogramaVideo";
import {
  guardarCampoSchema,
  escalarSchema,
  confirmarConsentimientoSchema,
  ejecutarGuardarCampo,
  ejecutarConfirmarConsentimiento,
  ejecutarEscalar,
  ejecutarCrearSolicitud,
} from "./herramientas";
import { enviarTextoLibre } from "@/lib/whatsapp/enviarTextoLibre";

const MAX_FALLOS = 2;
const MENSAJE_FALLO =
  "Tuvimos un problema técnico. En un momento te ayuda alguien de nuestro equipo. ¡Gracias por tu paciencia!";
const MAX_MENSAJES_HISTORIAL = 10;

/** Manda un mensaje del bot por WhatsApp y lo deja guardado en el historial del hilo. */
async function enviarYGuardarMensajeBot(
  admin: SupabaseClient,
  conversacionId: string,
  telefono: string,
  texto: string
): Promise<void> {
  const resultado = await enviarTextoLibre(telefono, texto);
  const { error } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: conversacionId,
    wa_message_id: resultado.ok ? resultado.waMessageId : undefined,
    direccion: "saliente",
    tipo: "texto",
    contenido: texto,
    estado_entrega: resultado.ok ? "enviado" : "fallido",
  });
  if (error) {
    console.error("Error guardando mensaje saliente del bot:", error);
  }
}

/**
 * Procesa un turno completo del bot para una conversación: arma el contexto,
 * llama al modelo, ejecuta las herramientas válidas, y manda la respuesta
 * por WhatsApp. Nunca lanza — cualquier fallo interno se traduce en un
 * incremento del contador de fallos o en escalamiento.
 */
export async function procesarTurnoBot(conversacionId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: conversacion } = await admin
    .from("whatsapp_conversaciones")
    .select("telefono_cliente, bot_datos_recopilados, bot_fallos_consecutivos, modo")
    .eq("id", conversacionId)
    .single();

  if (!conversacion || conversacion.modo !== "agente_ia") return;

  const { data: mensajesRecientes } = await admin
    .from("whatsapp_mensajes")
    .select("direccion, tipo, contenido")
    .eq("conversacion_id", conversacionId)
    .order("created_at", { ascending: false })
    .limit(MAX_MENSAJES_HISTORIAL);

  const historial = (mensajesRecientes ?? []).reverse();
  const ultimoMensaje = historial[historial.length - 1];
  if (!ultimoMensaje || ultimoMensaje.direccion !== "entrante") return;

  const textoEntrante = ultimoMensaje.contenido ?? "";

  // 1. Escalamiento por palabra clave — corre siempre, sin IA.
  const motivoEscalamiento = coincideEscalamiento(textoEntrante);
  if (motivoEscalamiento) {
    const resultado = await ejecutarEscalar(admin, conversacionId, { motivo: `Palabra clave: ${motivoEscalamiento}` });
    await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, resultado.mensaje);
    return;
  }

  let datosActuales = (conversacion.bot_datos_recopilados ?? {}) as Record<string, unknown>;
  let fallos = conversacion.bot_fallos_consecutivos ?? 0;
  let huboFallo = false;

  // 2. Armar el mensaje del modelo (el webhook ya transcribió/describió multimedia
  //    antes de guardar el mensaje entrante, así que textoEntrante ya viene siempre
  //    como texto plano acá).
  const esPrimerMensaje = historial.every((m) => m.direccion === "entrante");

  const mensajesModelo: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: construirPromptSistema(datosActuales, esPrimerMensaje) },
    ...historial.map((m) => ({
      role: (m.direccion === "entrante" ? "user" : "assistant") as "user" | "assistant",
      content: m.contenido ?? "",
    })),
  ];

  const respuestaModelo = await llamarModeloConHerramientas(mensajesModelo);

  if (!respuestaModelo.ok) {
    huboFallo = true;
  } else {
    for (const toolCall of respuestaModelo.toolCalls ?? []) {
      if (toolCall.nombre === "guardar_campo") {
        const parsed = guardarCampoSchema.safeParse(toolCall.argumentos);
        if (!parsed.success) {
          huboFallo = true;
          continue;
        }
        const resultado = await ejecutarGuardarCampo(admin, conversacionId, datosActuales, parsed.data);
        if (resultado.ok && resultado.datos) datosActuales = resultado.datos;
        else huboFallo = true;
      } else if (toolCall.nombre === "confirmar_consentimiento") {
        const parsed = confirmarConsentimientoSchema.safeParse(toolCall.argumentos);
        if (!parsed.success) {
          huboFallo = true;
          continue;
        }
        const resultado = await ejecutarConfirmarConsentimiento(admin, conversacionId, datosActuales, parsed.data);
        datosActuales = resultado.datos;
      } else if (toolCall.nombre === "escalar") {
        const parsed = escalarSchema.safeParse(toolCall.argumentos);
        const resultado = await ejecutarEscalar(admin, conversacionId, parsed.success ? parsed.data : { motivo: "Sin motivo especificado" });
        await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, resultado.mensaje);
        return;
      } else if (toolCall.nombre === "crear_solicitud") {
        const resultado = await ejecutarCrearSolicitud(admin, conversacionId, datosActuales);
        if (resultado.ok) {
          await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, resultado.mensaje);
          await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: 0 }).eq("id", conversacionId);
          return;
        }
        // Se ignora silenciosamente si aún faltan datos o consentimiento — no es un fallo.
      }
    }
  }

  // 3. Contador de fallos y respuesta final.
  if (huboFallo) {
    fallos += 1;
    if (fallos >= MAX_FALLOS) {
      await ejecutarEscalar(admin, conversacionId, { motivo: "El bot falló repetidamente" });
      await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, MENSAJE_FALLO);
      return;
    }
    await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: fallos }).eq("id", conversacionId);
  } else {
    await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: 0 }).eq("id", conversacionId);
  }

  const textoRespuesta = respuestaModelo.contenido?.trim();
  if (textoRespuesta) {
    await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, textoRespuesta);
  } else if (!huboFallo) {
    // El modelo a veces llama una herramienta sin generar texto — nunca dejar al cliente sin
    // respuesta, aunque el dato ya haya quedado guardado.
    await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, "Perfecto, ¿seguimos?");
  }
}

/** Transcribe o describe multimedia antes de que el orquestador lo trate como texto. Usado por el webhook. */
export async function convertirMultimediaATexto(
  tipo: "audio" | "imagen" | "video",
  buffer: ArrayBuffer,
  mimeType: string
): Promise<{ ok: boolean; texto?: string }> {
  if (tipo === "audio") {
    const resultado = await transcribirAudio(buffer, mimeType);
    return resultado.ok ? { ok: true, texto: resultado.texto } : { ok: false };
  }

  const imagenBuffer =
    tipo === "video" ? await extraerPrimerFotograma(buffer) : Buffer.from(buffer);
  if (!imagenBuffer) return { ok: false };

  const resultado = await describirImagen(imagenBuffer, tipo === "video" ? "image/jpeg" : mimeType);
  return resultado.ok ? { ok: true, texto: `[El cliente envió una ${tipo}]: ${resultado.descripcion}` } : { ok: false };
}
