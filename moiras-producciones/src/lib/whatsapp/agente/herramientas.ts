import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CAMPOS_EVENTO, camposEventoSchema, coercionarCampo, type CampoEvento } from "./camposEvento";
import { resolverOCrearCliente } from "@/lib/clientes/resolverOCrear";
import { enviarEmailsSolicitudNueva } from "@/lib/email/notificar-solicitud-nueva";
import { notificarLeadNuevoPorWhatsapp } from "@/lib/whatsapp/notificacionLead";
import { formatFolio } from "@/lib/utils";

const CONSENTIMIENTO_TIPO = "whatsapp_bot_consentimiento";
const CONSENTIMIENTO_TEXTO_VERSION = "agente-whatsapp-v1";
const VENTANA_INACTIVIDAD_HORAS = 24;

export const guardarCampoSchema = z.object({
  nombre: z.enum(CAMPOS_EVENTO),
  valor: z.string().min(1),
});

export const escalarSchema = z.object({
  motivo: z.string().min(1),
});

export const confirmarConsentimientoSchema = z.object({
  acepta: z.boolean(),
});

export const crearSolicitudSchema = z.object({});

/**
 * Guarda un campo del evento en bot_datos_recopilados. Valida el campo
 * individual antes de guardar — si no pasa, no se guarda nada y se le avisa
 * al llamador que falló (cuenta como 1 fallo en el orquestador).
 */
export async function ejecutarGuardarCampo(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>,
  args: z.infer<typeof guardarCampoSchema>
): Promise<{ ok: boolean; datos?: Record<string, unknown> }> {
  const nombre = args.nombre as CampoEvento;
  const valorCoercionado = coercionarCampo(nombre, args.valor);

  const campoSchema = camposEventoSchema.pick({ [nombre]: true } as Record<CampoEvento, true>);
  const validacion = campoSchema.safeParse({ [nombre]: valorCoercionado });
  if (!validacion.success) {
    return { ok: false };
  }

  const datosActualizados = { ...datosActuales, [nombre]: valorCoercionado };
  const { error } = await admin
    .from("whatsapp_conversaciones")
    .update({ bot_datos_recopilados: datosActualizados })
    .eq("id", conversacionId);

  if (error) {
    console.error("Error guardando campo del bot:", error);
    return { ok: false };
  }
  return { ok: true, datos: datosActualizados };
}

/** Guarda si el cliente aceptó o no el consentimiento (Ley 21.719). */
export async function ejecutarConfirmarConsentimiento(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>,
  args: z.infer<typeof confirmarConsentimientoSchema>
): Promise<{ ok: boolean; datos: Record<string, unknown> }> {
  const datosActualizados = { ...datosActuales, consentimiento_confirmado: args.acepta };
  const { error } = await admin
    .from("whatsapp_conversaciones")
    .update({ bot_datos_recopilados: datosActualizados })
    .eq("id", conversacionId);

  if (error) {
    console.error("Error guardando consentimiento del bot:", error);
    return { ok: false, datos: datosActuales };
  }
  return { ok: true, datos: datosActualizados };
}

/** Pasa la conversación a modo humano y registra el motivo. Siempre "exitoso". */
export async function ejecutarEscalar(
  admin: SupabaseClient,
  conversacionId: string,
  args: z.infer<typeof escalarSchema>
): Promise<{ ok: true; mensaje: string }> {
  await admin
    .from("whatsapp_conversaciones")
    .update({ modo: "humano", bot_fallos_consecutivos: 0 })
    .eq("id", conversacionId);

  await admin.from("actividades").insert({
    entidad_tipo: "whatsapp_conversacion",
    entidad_id: conversacionId,
    tipo: "whatsapp_bot_escalado",
    actor_tipo: "sistema",
    datos: { motivo: args.motivo },
  });

  return {
    ok: true,
    mensaje: "En un momento te ayuda alguien de nuestro equipo. ¡Gracias por tu paciencia!",
  };
}

/**
 * Crea la Solicitud si y solo si todos los campos obligatorios están
 * completos y el cliente ya confirmó el consentimiento. Si no se cumple, se
 * ignora sin error — el modelo se apuró, la conversación sigue.
 */
export async function ejecutarCrearSolicitud(
  admin: SupabaseClient,
  conversacionId: string,
  datosActuales: Record<string, unknown>
): Promise<{ ok: boolean; mensaje: string }> {
  if (datosActuales.consentimiento_confirmado !== true) {
    return { ok: false, mensaje: "" };
  }

  const validacion = camposEventoSchema.safeParse(datosActuales);
  if (!validacion.success) {
    return { ok: false, mensaje: "" };
  }
  // rut/razon_social/giro/direccion_cliente son datos del CLIENTE, no de la
  // cotización — cotizaciones no tiene esas columnas, así que se separan acá
  // y van a resolverOCrearCliente en vez de al insert de más abajo.
  const { rut, razon_social, giro, direccion_cliente, ...data } = validacion.data;

  let clienteId: string;
  try {
    clienteId = await resolverOCrearCliente(admin, {
      nombre_cliente: data.nombre_cliente,
      nombre_pareja: data.nombre_pareja,
      email: data.email,
      telefono: data.telefono,
      rut,
      razon_social,
      giro,
      direccion: direccion_cliente,
    });
  } catch (err) {
    console.error("Error resolviendo cliente desde el bot:", err);
    return { ok: false, mensaje: "" };
  }

  const { data: inserted, error } = await admin
    .from("cotizaciones")
    .insert({ ...data, cliente_id: clienteId, origen: "whatsapp", estado: "nueva" })
    .select("id, folio")
    .single();

  if (error || !inserted) {
    console.error("Error creando solicitud desde el bot:", error);
    return { ok: false, mensaje: "" };
  }

  const cotizacionId = inserted.id as string;
  const folio = inserted.folio as number;

  await admin.from("consentimientos").insert({
    lead_id: cotizacionId,
    cliente_id: clienteId,
    tipo: CONSENTIMIENTO_TIPO,
    texto_version: CONSENTIMIENTO_TEXTO_VERSION,
    ip: null,
    user_agent: "whatsapp-bot",
  });

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: cotizacionId,
    cliente_id: clienteId,
    tipo: "lead_creado",
    actor_tipo: "sistema",
    datos: { origen: "whatsapp", tipo_evento: data.tipo_evento, creado_por: "agente_ia" },
  });

  // Limpia los datos recopilados para que, si el cliente vuelve a escribir
  // más adelante por otro evento, el bot no arrastre los datos del anterior.
  await admin.from("whatsapp_conversaciones").update({ bot_datos_recopilados: {} }).eq("id", conversacionId);

  // Mismo aviso que recibe el equipo cuando la Solicitud llega por el
  // cotizador web — el origen del lead (bot de WhatsApp) no debería
  // significar que el equipo se entera después o de otra forma.
  await enviarEmailsSolicitudNueva(data, cotizacionId, folio);
  try {
    await notificarLeadNuevoPorWhatsapp(admin, {
      nombre_cliente: data.nombre_cliente,
      tipo_evento: data.tipo_evento,
      fecha_evento: data.fecha_evento,
      telefono: data.telefono,
    });
  } catch (err) {
    console.error("Error notificando lead nuevo por WhatsApp (bot):", err);
  }

  return {
    ok: true,
    mensaje:
      `¡Listo! Ya registramos tu solicitud, tu folio es ${formatFolio(folio)}. Un ejecutivo te va a ` +
      "contactar dentro de las próximas 48 horas hábiles con tu cotización. ¡Gracias!",
  };
}

/**
 * Si pasaron más de VENTANA_INACTIVIDAD_HORAS desde el último mensaje del
 * cliente y quedaron datos a medio recopilar (por ejemplo, se escaló a un
 * humano sin llegar a crear la Solicitud, o el cliente simplemente dejó de
 * responder), se asume que fue un intento abandonado y se limpian antes de
 * procesar el mensaje nuevo — así no se mezclan con una conversación que
 * puede ser sobre un evento totalmente distinto. Se llama con el valor de
 * ultima_entrada_cliente_en de ANTES de registrar el mensaje entrante actual.
 */
export async function limpiarDatosBotSiInactivo(admin: SupabaseClient, conversacionId: string): Promise<void> {
  const { data: conversacion } = await admin
    .from("whatsapp_conversaciones")
    .select("ultima_entrada_cliente_en, bot_datos_recopilados")
    .eq("id", conversacionId)
    .single();

  if (!conversacion?.ultima_entrada_cliente_en) return;

  const datos = (conversacion.bot_datos_recopilados ?? {}) as Record<string, unknown>;
  if (Object.keys(datos).length === 0) return;

  const horasInactivo =
    (Date.now() - new Date(conversacion.ultima_entrada_cliente_en as string).getTime()) / (60 * 60 * 1000);
  if (horasInactivo < VENTANA_INACTIVIDAD_HORAS) return;

  // El nombre del cliente se conserva — igual que el teléfono (que ya vive
  // aparte, en telefono_cliente), no cambia entre intentos, así que no hay
  // razón para volver a pedirlo si el cliente retoma la conversación días
  // después.
  const datosNuevos = datos.nombre_cliente !== undefined ? { nombre_cliente: datos.nombre_cliente } : {};

  await admin
    .from("whatsapp_conversaciones")
    .update({ bot_datos_recopilados: datosNuevos, bot_recordatorio_enviado_en: null })
    .eq("id", conversacionId);
}
