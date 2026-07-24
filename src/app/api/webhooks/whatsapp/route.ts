import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { procesarTurnoBot, convertirMultimediaATexto } from "@/lib/whatsapp/agente/responder";
import { limpiarDatosBotSiInactivo } from "@/lib/whatsapp/agente/herramientas";

const GRAPH_API_VERSION = "v21.0";

function soloDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

function firmaValida(rawBody: string, header: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret || !header) return false;

  const esperada = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const recibida = header.replace("sha256=", "");

  if (esperada.length !== recibida.length) return false;
  return timingSafeEqual(Buffer.from(esperada), Buffer.from(recibida));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse("Verificación fallida", { status: 403 });
}

interface MetaMensaje {
  from: string;
  id: string;
  timestamp: string;
  type: string;
  text?: { body: string };
  image?: { id: string; mime_type: string; caption?: string };
  document?: { id: string; mime_type: string; caption?: string; filename?: string };
  audio?: { id: string; mime_type: string };
  video?: { id: string; mime_type: string; caption?: string };
  location?: { latitude: number; longitude: number; name?: string; address?: string };
}

interface MetaStatus {
  id: string;
  status: string;
  recipient_id: string;
}

async function obtenerOCrearConversacion(
  admin: ReturnType<typeof createAdminClient>,
  telefono: string,
  nombreContacto: string | undefined
) {
  const { data: existente } = await admin
    .from("whatsapp_conversaciones")
    .select("id")
    .eq("telefono_cliente", telefono)
    .maybeSingle();

  if (existente) return existente.id as string;

  let clienteId: string | null = null;
  const { data: clientes } = await admin.from("clientes").select("id, telefono");
  const match = clientes?.find((c) => c.telefono && soloDigitos(c.telefono).endsWith(telefono.slice(-9)));
  if (match) clienteId = match.id;

  const { data: nueva, error } = await admin
    .from("whatsapp_conversaciones")
    .insert({
      telefono_cliente: telefono,
      nombre_contacto: nombreContacto,
      cliente_id: clienteId,
    })
    .select("id")
    .single();

  if (error || !nueva) throw new Error("No se pudo crear la conversación de WhatsApp");
  return nueva.id as string;
}

async function descargarYGuardarMedia(
  admin: ReturnType<typeof createAdminClient>,
  conversacionId: string,
  mediaId: string,
  mimeType: string
): Promise<{ path: string; buffer: ArrayBuffer } | null> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  if (!token) return null;

  try {
    const metaRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${mediaId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!metaRes.ok) return null;
    const meta = await metaRes.json();

    const archivoRes = await fetch(meta.url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!archivoRes.ok) return null;

    const buffer = await archivoRes.arrayBuffer();
    const extension = mimeType.split("/")[1]?.split(";")[0] ?? "bin";
    const path = `${conversacionId}/${mediaId}.${extension}`;

    const { error } = await admin.storage
      .from("whatsapp-media")
      .upload(path, buffer, { contentType: mimeType });

    return error ? null : { path, buffer };
  } catch (err) {
    console.error("Error descargando media de WhatsApp:", err);
    return null;
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();

  if (!firmaValida(rawBody, request.headers.get("x-hub-signature-256"))) {
    return new NextResponse("Firma inválida", { status: 401 });
  }

  const admin = createAdminClient();
  const payload = JSON.parse(rawBody);

  try {
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value;

        for (const mensaje of (value.messages ?? []) as MetaMensaje[]) {
          const telefono = mensaje.from;
          const nombreContacto = value.contacts?.[0]?.profile?.name;
          const conversacionId = await obtenerOCrearConversacion(admin, telefono, nombreContacto);

          // Se llama ANTES de actualizar ultima_entrada_cliente_en más abajo,
          // para poder comparar contra el momento del mensaje anterior del cliente.
          await limpiarDatosBotSiInactivo(admin, conversacionId);

          let tipo = "otro";
          let contenido: string | undefined;
          let mediaResultado: { path: string; buffer: ArrayBuffer } | null = null;
          let mediaMime: string | undefined;

          if (mensaje.type === "text") {
            tipo = "texto";
            contenido = mensaje.text?.body;
          } else if (mensaje.type === "image" && mensaje.image) {
            tipo = "imagen";
            contenido = mensaje.image.caption;
            mediaMime = mensaje.image.mime_type;
            mediaResultado = await descargarYGuardarMedia(admin, conversacionId, mensaje.image.id, mensaje.image.mime_type);
          } else if (mensaje.type === "document" && mensaje.document) {
            tipo = "documento";
            contenido = mensaje.document.caption ?? mensaje.document.filename;
            mediaMime = mensaje.document.mime_type;
            mediaResultado = await descargarYGuardarMedia(admin, conversacionId, mensaje.document.id, mensaje.document.mime_type);
          } else if (mensaje.type === "audio" && mensaje.audio) {
            tipo = "audio";
            mediaMime = mensaje.audio.mime_type;
            mediaResultado = await descargarYGuardarMedia(admin, conversacionId, mensaje.audio.id, mensaje.audio.mime_type);
          } else if (mensaje.type === "video" && mensaje.video) {
            tipo = "video";
            contenido = mensaje.video.caption;
            mediaMime = mensaje.video.mime_type;
            mediaResultado = await descargarYGuardarMedia(admin, conversacionId, mensaje.video.id, mensaje.video.mime_type);
          } else if (mensaje.type === "location" && mensaje.location) {
            tipo = "ubicacion";
            contenido = mensaje.location.name ?? mensaje.location.address ?? `${mensaje.location.latitude},${mensaje.location.longitude}`;
          }

          // Si es audio/imagen/video, convertir a texto para que el bot lo entienda.
          // Reusa el buffer que descargarYGuardarMedia ya trajo — evita volver a bajarlo de Storage.
          let contenidoParaBot: string | undefined = contenido;
          if ((tipo === "audio" || tipo === "imagen" || tipo === "video") && mediaResultado) {
            const tipoMultimedia = tipo === "imagen" ? "imagen" : tipo === "video" ? "video" : "audio";
            const resultado = await convertirMultimediaATexto(tipoMultimedia, mediaResultado.buffer, mediaMime ?? "application/octet-stream");
            if (resultado.ok) contenidoParaBot = resultado.texto;
          }

          const { error: insertError } = await admin.from("whatsapp_mensajes").insert({
            conversacion_id: conversacionId,
            wa_message_id: mensaje.id,
            direccion: "entrante",
            tipo,
            contenido: contenidoParaBot ?? contenido,
            media_path: mediaResultado?.path ?? null,
            media_mime_type: mediaMime,
          });
          // Los reintentos de Meta ante una respuesta lenta pueden repetir el mismo
          // mensaje; el unique en wa_message_id descarta el duplicado silenciosamente.
          if (insertError && insertError.code !== "23505") {
            console.error("Error guardando mensaje entrante de WhatsApp:", insertError);
          }

          await admin
            .from("whatsapp_conversaciones")
            // bot_recordatorio_enviado_en se limpia acá: el cliente volvió a escribir,
            // así que si vuelve a quedar inactivo más adelante puede recibir otro
            // recordatorio (si no se limpiara, solo se le manda uno en toda la vida
            // de la conversación).
            .update({ ultima_entrada_cliente_en: new Date().toISOString(), leido: false, bot_recordatorio_enviado_en: null })
            .eq("id", conversacionId);

          // procesarTurnoBot ya revisa el modo de la conversación y no hace nada si no es agente_ia.
          await procesarTurnoBot(conversacionId);
        }

        for (const status of (value.statuses ?? []) as MetaStatus[]) {
          if (!["delivered", "read", "failed"].includes(status.status)) continue;
          const estado = status.status === "delivered" ? "entregado" : status.status === "read" ? "leido" : "fallido";
          await admin
            .from("whatsapp_mensajes")
            .update({ estado_entrega: estado })
            .eq("wa_message_id", status.id);
        }
      }
    }
  } catch (err) {
    console.error("Error procesando webhook de WhatsApp:", err);
  }

  return new NextResponse("OK", { status: 200 });
}
