import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { enviarPlantillaWhatsapp } from "@/lib/whatsapp/enviar";

const VENTANA_HORAS = 24;

const mensajeSchema = z.union([
  z.object({ contenido: z.string().trim().min(1) }),
  z.object({ plantilla_id: z.string().uuid(), variables: z.array(z.string()).optional() }),
]);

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = mensajeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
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

  let waMessageId: string | undefined;
  let contenidoParaGuardar: string;
  let tipoParaGuardar: "texto" | "plantilla";

  if ("contenido" in parsed.data) {
    if (!dentroDeVentana) {
      return NextResponse.json(
        { error: "Esta conversación está fuera de la ventana de 24 horas. Elige una plantilla para escribir." },
        { status: 400 }
      );
    }

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!accessToken || !phoneNumberId) {
      console.error("Faltan WHATSAPP_ACCESS_TOKEN / WHATSAPP_PHONE_NUMBER_ID en las variables de entorno");
      return NextResponse.json(
        { error: "WhatsApp no está configurado todavía. Contacta al administrador técnico." },
        { status: 500 }
      );
    }

    try {
      const res = await fetch(
        `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: conversacion.telefono_cliente,
            type: "text",
            text: { body: parsed.data.contenido },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        console.error("Error de la API de WhatsApp:", data);
        return NextResponse.json(
          { error: data?.error?.message ?? "No se pudo enviar el mensaje" },
          { status: 502 }
        );
      }
      waMessageId = data?.messages?.[0]?.id;
    } catch (err) {
      console.error("Error llamando a la API de WhatsApp:", err);
      return NextResponse.json({ error: "No se pudo enviar el mensaje" }, { status: 502 });
    }

    contenidoParaGuardar = parsed.data.contenido;
    tipoParaGuardar = "texto";
  } else {
    const { data: plantilla, error: plantillaError } = await admin
      .from("whatsapp_plantillas")
      .select("nombre, idioma, cuerpo")
      .eq("id", parsed.data.plantilla_id)
      .single();

    if (plantillaError || !plantilla) {
      return NextResponse.json({ error: "Plantilla no encontrada" }, { status: 404 });
    }

    const resultado = await enviarPlantillaWhatsapp(
      conversacion.telefono_cliente,
      plantilla.nombre,
      plantilla.idioma,
      parsed.data.variables ?? []
    );

    if (!resultado.ok) {
      console.error("Error de la API de WhatsApp:", resultado.error);
      return NextResponse.json({ error: resultado.error }, { status: 502 });
    }

    waMessageId = resultado.waMessageId;
    contenidoParaGuardar = plantilla.cuerpo;
    tipoParaGuardar = "plantilla";
  }

  const { error: insertError } = await admin.from("whatsapp_mensajes").insert({
    conversacion_id: id,
    wa_message_id: waMessageId,
    direccion: "saliente",
    tipo: tipoParaGuardar,
    contenido: contenidoParaGuardar,
    estado_entrega: "enviado",
    enviado_por: permiso.userId,
  });

  if (insertError) {
    console.error("Error guardando mensaje saliente de WhatsApp:", insertError);
  }

  return NextResponse.json({ success: true });
}
