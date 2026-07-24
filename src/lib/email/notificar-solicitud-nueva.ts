import { Resend } from "resend";
import { buildBaseEmail, getEmailDesignTokens } from "@/lib/email-templates";
import { formatFolio } from "@/lib/utils";

export interface DatosSolicitudEmail {
  tipo_evento: string;
  fecha_evento: string;
  hora_inicio: string;
  hora_termino: string;
  lugar_evento: string;
  region: string;
  nombre_cliente: string;
  nombre_pareja?: string;
  email: string;
  telefono: string;
  num_invitados: number;
  servicios: string[];
  descripcion?: string;
  como_conocio?: string;
  presupuesto_estimado?: string;
}

/**
 * Manda el email al equipo y la confirmación al cliente cuando se crea una
 * Solicitud nueva — usado tanto por el cotizador web como por el bot de
 * WhatsApp, para que ambos canales de origen avisen igual. Best-effort: si
 * Resend falla, la Solicitud ya quedó guardada en el CRM, no se revierte nada.
 */
export async function enviarEmailsSolicitudNueva(
  data: DatosSolicitudEmail,
  cotizacionId: string,
  folio: number
): Promise<void> {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";
    const equipo = process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl";

    await resend.emails.send({
      from,
      to: equipo,
      subject: `Nueva solicitud ${formatFolio(folio)}: ${data.tipo_evento} de ${data.nombre_cliente}`,
      html: await buildEmailEquipo(data, cotizacionId, folio),
    });

    await resend.emails.send({
      from,
      to: data.email,
      subject: `Recibimos tu solicitud ${formatFolio(folio)} — Moiras Producciones`,
      html: await buildEmailCliente(data, folio),
    });
  } catch (err) {
    console.error("Resend error:", err);
  }
}

async function buildEmailEquipo(data: DatosSolicitudEmail, id: string, folio: number) {
  const { primaryColor } = await getEmailDesignTokens();
  const contentHtml = `
    <h2 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px;">Nueva solicitud recibida</h2>
    <p style="margin: 0 0 16px;"><strong>Folio:</strong> ${formatFolio(folio)}</p>
    <p style="margin: 0 0 16px;"><strong>ID del Lead:</strong> ${id}</p>
    <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse: collapse; margin-bottom: 24px;">
      <tr><td style="border-bottom: 1px solid #E5E7EB; width: 30%;"><strong>Cliente</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.nombre_cliente}${data.nombre_pareja ? ` & ${data.nombre_pareja}` : ""}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Email</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.email}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Teléfono</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.telefono}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Evento</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.tipo_evento}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Fecha</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.fecha_evento}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Horario</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.hora_inicio} – ${data.hora_termino}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Lugar</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.lugar_evento}, ${data.region}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Invitados</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.num_invitados}</td></tr>
      <tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Servicios</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.servicios.join(", ")}</td></tr>
      ${data.presupuesto_estimado ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Presupuesto</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.presupuesto_estimado}</td></tr>` : ""}
      ${data.descripcion ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Descripción</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.descripcion}</td></tr>` : ""}
      ${data.como_conocio ? `<tr><td style="border-bottom: 1px solid #E5E7EB;"><strong>Fuente</strong></td><td style="border-bottom: 1px solid #E5E7EB;">${data.como_conocio}</td></tr>` : ""}
    </table>
    <p style="color:#6B7280; font-size:12px; margin: 0;">Revisa este lead en la sección de Cotizaciones del panel.</p>
  `;

  return buildBaseEmail({
    title: `Nueva solicitud: ${data.tipo_evento}`,
    contentHtml,
  });
}

async function buildEmailCliente(data: DatosSolicitudEmail, folio: number) {
  const { primaryColor } = await getEmailDesignTokens();
  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Hemos recibido tu solicitud!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>${data.nombre_cliente}</strong>,</p>
    <p style="margin: 0 0 16px;">Gracias por cotizar con nosotros. Hemos recibido tu solicitud para tu <strong>${data.tipo_evento}</strong> el día <strong>${data.fecha_evento}</strong> en ${data.lugar_evento}.</p>
    <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px;">Tu número de folio es <strong>${formatFolio(folio)}</strong> — guárdalo para cualquier consulta sobre tu solicitud.</p>
      <p style="margin: 0;">Nuestro equipo ya está revisando los detalles y te enviaremos una cotización formal y personalizada <strong>dentro de las próximas 48 horas hábiles</strong>.</p>
    </div>
    <p style="margin: 0 0 24px;">Si tienes alguna pregunta urgente o necesitas agregar más información, puedes responder directamente a este correo o contactarnos por nuestro canal oficial de WhatsApp.</p>
    <p style="margin: 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  return buildBaseEmail({
    title: "Recibimos tu solicitud — Moiras Producciones",
    preheader: "Tu cotización ya está en nuestras manos.",
    contentHtml,
  });
}
