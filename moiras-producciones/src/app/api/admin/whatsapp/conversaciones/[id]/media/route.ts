import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const VENTANA_HORAS = 24;
const GRAPH_API_VERSION = "v21.0";

const LIMITES: Record<string, { maxBytes: number; mimes: string[] }> = {
  imagen: { maxBytes: 5 * 1024 * 1024, mimes: ["image/jpeg", "image/png"] },
  documento: {
    maxBytes: 100 * 1024 * 1024,
    mimes: [
      "text/plain",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/pdf",
    ],
  },
  audio: { maxBytes: 16 * 1024 * 1024, mimes: ["audio/aac", "audio/amr", "audio/mpeg", "audio/mp4", "audio/ogg"] },
  video: { maxBytes: 16 * 1024 * 1024, mimes: ["video/3gpp", "video/mp4"] },
};

const TIPO_A_GRAPH: Record<string, string> = {
  imagen: "image",
  documento: "document",
  audio: "audio",
  video: "video",
};

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para enviar mensajes de WhatsApp" },
      { status: permiso.status }
    );
  }

  const form = await request.formData();
  const file = form.get("file");
  const tipo = form.get("tipo");
  const caption = form.get("caption");

  if (!(file instanceof File) || typeof tipo !== "string" || !LIMITES[tipo]) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const limite = LIMITES[tipo];
  if (file.size > limite.maxBytes) {
    return NextResponse.json(
      { error: `El archivo supera el límite de ${Math.round(limite.maxBytes / 1024 / 1024)}MB para ${tipo}` },
      { status: 400 }
    );
  }
  if (!limite.mimes.includes(file.type)) {
    return NextResponse.json({ error: `Formato no soportado para ${tipo}: ${file.type}` }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: conversacion, error: convError } = await admin
    .from("whatsapp_conversaciones")
    .select("telefono_cliente, ultima_entrada_cliente_en")
    .eq("id", id)
    .single();

  if (convError || !conversacion) {
    return NextResponse.json({ error: "Conversación no encontrada" }, { status: 404 });
  }

  const dentroDeVentana =
    !!conversacion.ultima_entrada_cliente_en &&
    Date.now() - new Date(conversacion.ultima_entrada_cliente_en).getTime() < VENTANA_HORAS * 60 * 60 * 1000;
  if (!dentroDeVentana) {
    return NextResponse.json(
      { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
      { status: 400 }
    );
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) {
    return NextResponse.json({ error: "Faltan credenciales de WhatsApp" }, { status: 500 });
  }

  const buffer = await file.arrayBuffer();

  // 1. Subir el archivo a la Graph API para obtener un media id.
  const formSubida = new FormData();
  formSubida.append("messaging_product", "whatsapp");
  formSubida.append("file", new Blob([buffer], { type: file.type }), file.name);

  const subidaRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formSubida,
  });
  const subidaData = await subidaRes.json();
  if (!subidaRes.ok || !subidaData?.id) {
    console.error("Error subiendo media a WhatsApp:", subidaData?.error?.message);
    return NextResponse.json({ error: subidaData?.error?.message ?? "No se pudo subir el archivo" }, { status: 502 });
  }
  const mediaId = subidaData.id as string;

  // 2. Mandar el mensaje referenciando el media id.
  const tipoGraph = TIPO_A_GRAPH[tipo];
  const captionTexto = typeof caption === "string" && caption.trim() ? caption.trim() : undefined;
  const envioRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: conversacion.telefono_cliente,
      type: tipoGraph,
      [tipoGraph]: { id: mediaId, ...(captionTexto ? { caption: captionTexto } : {}) },
    }),
  });
  const envioData = await envioRes.json();
  if (!envioRes.ok) {
    console.error("Error enviando media por WhatsApp:", envioData?.error?.message);
    return NextResponse.json({ error: envioData?.error?.message ?? "No se pudo enviar el archivo" }, { status: 502 });
  }

  // 3. Guardar una copia en Storage para poder mostrarla en el chat después.
  const extension = file.name.split(".").pop() ?? "bin";
  const path = `${id}/saliente-${Date.now()}.${extension}`;
  const { error: storageError } = await admin.storage
    .from("whatsapp-media")
    .upload(path, buffer, { contentType: file.type });
  if (storageError) {
    console.error("Error guardando copia de media saliente:", storageError);
  }

  const { error: insertError } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: id,
    wa_message_id: envioData?.messages?.[0]?.id,
    direccion: "saliente",
    tipo,
    contenido: captionTexto ?? null,
    media_path: storageError ? null : path,
    media_mime_type: file.type,
    estado_entrega: "enviado",
    enviado_por: permiso.userId,
  });
  if (insertError) {
    console.error("Error guardando mensaje saliente de WhatsApp:", insertError);
  }

  return NextResponse.json({ success: true });
}
