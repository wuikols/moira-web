import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/server";
import { coincideEscalamiento } from "@/config/agente-escalamiento";
import { construirPromptSistema } from "./promptSistema";
import { llamarModeloConHerramientas, llamarModeloRespuestaFinal } from "./clienteNim";
import type OpenAI from "openai";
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
import { camposEventoSchema } from "./camposEvento";
import { enviarTextoLibre } from "@/lib/whatsapp/enviarTextoLibre";
import { marcarLeidoYEscribiendo } from "@/lib/whatsapp/marcarEscribiendo";
import { getConfiguracionSitio } from "@/lib/config-sitio";

const MAX_FALLOS = 2;
const MENSAJE_FALLO =
  "Tuvimos un problema técnico. En un momento te ayuda alguien de nuestro equipo. ¡Gracias por tu paciencia!";
const MENSAJE_SIN_TEXTO = "Uy, se me cruzaron los cables un segundo 😅 ¿me repites lo último que me dijiste?";
const MAX_MENSAJES_HISTORIAL = 20;

/** Manda un mensaje del bot por WhatsApp y lo deja guardado en el historial del hilo. */
export async function enviarYGuardarMensajeBot(
  admin: SupabaseClient,
  conversacionId: string,
  telefono: string,
  texto: string
): Promise<void> {
  // Demora aleatoria de 2-4s para que la respuesta no se sienta instantánea —
  // el indicador de "escribiendo..." de WhatsApp se ve durante este tiempo.
  await new Promise((resolve) => setTimeout(resolve, 2000 + Math.random() * 2000));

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

  const configSitio = await getConfiguracionSitio();
  if (configSitio?.bot_pausado_global) return;

  const { data: mensajesRecientes } = await admin
    .from("whatsapp_mensajes")
    .select("direccion, tipo, contenido, wa_message_id")
    .eq("conversacion_id", conversacionId)
    .order("created_at", { ascending: false })
    .limit(MAX_MENSAJES_HISTORIAL);

  const historial = (mensajesRecientes ?? []).reverse();
  const ultimoMensaje = historial[historial.length - 1];
  if (!ultimoMensaje || ultimoMensaje.direccion !== "entrante") return;

  if (ultimoMensaje.wa_message_id) {
    await marcarLeidoYEscribiendo(ultimoMensaje.wa_message_id);
  }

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

  const mensajesModelo: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: construirPromptSistema(datosActuales, esPrimerMensaje, conversacion.telefono_cliente) },
    ...historial.map((m) => ({
      role: (m.direccion === "entrante" ? "user" : "assistant") as "user" | "assistant",
      content: m.contenido ?? "",
    })),
  ];

  const respuestaModelo = await llamarModeloConHerramientas(mensajesModelo);
  const resultadosToolCalls: Array<{ id: string; contenido: string }> = [];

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
        if (resultado.ok && resultado.datos) {
          datosActuales = resultado.datos;
          resultadosToolCalls.push({ id: toolCall.id, contenido: "Dato guardado." });
        } else {
          huboFallo = true;
        }
      } else if (toolCall.nombre === "confirmar_consentimiento") {
        const parsed = confirmarConsentimientoSchema.safeParse(toolCall.argumentos);
        if (!parsed.success) {
          huboFallo = true;
          continue;
        }
        const resultado = await ejecutarConfirmarConsentimiento(admin, conversacionId, datosActuales, parsed.data);
        datosActuales = resultado.datos;
        resultadosToolCalls.push({ id: toolCall.id, contenido: "Consentimiento registrado." });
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
        // El modelo llamó crear_solicitud pero faltan datos/consentimiento o falló el
        // insert — se marca como fallo para descartar el texto que haya redactado en
        // este turno (si no, queda diciendo "estoy creando tu solicitud" sin haberlo
        // logrado, exactamente el engaño que este flag existe para evitar).
        huboFallo = true;
      }
    }
  }

  // Verificación determinística, corre todos los turnos sin importar si el modelo
  // llamó crear_solicitud o no: si ya están todos los campos válidos y el
  // consentimiento confirmado, se crea la solicitud acá mismo. Así la creación
  // real no depende de que el modelo recuerde invocar la herramienta — el
  // caso visto en producción fue justo ese: el modelo decía "estoy creando tu
  // solicitud" turno tras turno sin llamarla nunca. ejecutarCrearSolicitud limpia
  // bot_datos_recopilados al crear con éxito, así que esto no puede duplicar la
  // solicitud en turnos futuros.
  if (!huboFallo && datosActuales.consentimiento_confirmado === true && camposEventoSchema.safeParse(datosActuales).success) {
    const resultado = await ejecutarCrearSolicitud(admin, conversacionId, datosActuales);
    if (resultado.ok) {
      await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, resultado.mensaje);
      await admin.from("whatsapp_conversaciones").update({ bot_fallos_consecutivos: 0 }).eq("id", conversacionId);
      return;
    }
  }

  // Si el modelo llamó una herramienta (guardar_campo/confirmar_consentimiento) sin escribir
  // texto en la misma respuesta, le devolvemos el resultado y le pedimos que redacte la
  // respuesta final — así nunca se guarda el dato en silencio, sin avisarle al cliente.
  if (respuestaModelo.ok && !huboFallo && !respuestaModelo.contenido?.trim() && resultadosToolCalls.length > 0) {
    const mensajesSeguimiento: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      ...mensajesModelo,
      {
        role: "assistant",
        content: respuestaModelo.contenido ?? null,
        tool_calls: (respuestaModelo.toolCalls ?? []).map((tc) => ({
          id: tc.id,
          type: "function" as const,
          function: { name: tc.nombre, arguments: JSON.stringify(tc.argumentos) },
        })),
      },
      ...resultadosToolCalls.map((r) => ({
        role: "tool" as const,
        tool_call_id: r.id,
        content: r.contenido,
      })),
    ];
    const seguimiento = await llamarModeloRespuestaFinal(mensajesSeguimiento);
    if (seguimiento.ok && seguimiento.contenido) {
      respuestaModelo.contenido = seguimiento.contenido;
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

  // Si algo falló ejecutando una herramienta en este turno (ej. guardar_campo
  // con un valor que no pasó la validación, como un teléfono mal formado), el
  // texto que el modelo redactó junto a esa llamada no es confiable — puede
  // sonar a que todo salió bien ("ya quedó listo") aunque el dato realmente
  // no se haya guardado. Se descarta y se pide el dato de nuevo en vez de
  // arriesgarse a repetir el mismo engaño que ya se vio con un teléfono real.
  const textoRespuesta = huboFallo ? undefined : respuestaModelo.contenido?.trim();
  if (textoRespuesta) {
    await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, textoRespuesta);
  } else {
    // El modelo terminó el turno sin texto (ej. se quedó sin presupuesto de
    // tokens a mitad de un tool call, o llamó una herramienta sin redactar
    // nada) — nunca dejar al cliente sin ninguna respuesta visible, o el bot
    // se ve "pegado".
    await enviarYGuardarMensajeBot(admin, conversacionId, conversacion.telefono_cliente, MENSAJE_SIN_TEXTO);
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
