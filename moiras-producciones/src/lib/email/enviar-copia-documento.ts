import { Resend } from "resend";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";
import type { ContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";

/**
 * Correo con copia en PDF adjunta (Cotización aprobada / Contrato firmado),
 * como respaldo de la firma electrónica simple del cliente — mismo diseño
 * de marca que el resto de los correos del sistema.
 */
export async function enviarCopiaDocumentoPDF({
  to,
  subject,
  tituloEmail,
  preheader,
  mensajeIntro,
  linkVerOnline,
  contacto,
  buffer,
  filename,
}: {
  to: string;
  subject: string;
  tituloEmail: string;
  preheader: string;
  mensajeIntro: string;
  linkVerOnline: string;
  contacto: ContactoEjecutivo;
  buffer: Buffer;
  filename: string;
}) {
  const { primaryColor, textColor } = await getEmailDesignTokens();

  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">${tituloEmail}</h1>
    <p style="margin: 0 0 16px;">${mensajeIntro}</p>
    <p style="margin: 0 0 24px;">Adjuntamos una copia en PDF para tus registros, con el respaldo de tu firma electrónica.</p>
    ${buildEmailButton("Ver online", linkVerOnline, primaryColor, textColor)}
    <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-top: 8px;">
      <p style="margin: 0 0 4px; font-weight: 600;">¿Tienes dudas o necesitas ayuda?</p>
      <p style="margin: 0;">Escríbele directamente a <strong>${contacto.nombre}</strong>${contacto.telefono ? ` (${contacto.telefono})` : ""} o responde este correo a <a href="mailto:${contacto.email}" style="color: ${primaryColor};">${contacto.email}</a>.</p>
    </div>
    <p style="margin: 24px 0 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  const html = await buildBaseEmail({ title: tituloEmail, preheader, contentHtml });

  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

  await resend.emails.send({
    from,
    to,
    subject,
    html,
    attachments: [{ filename, content: buffer }],
  });
}
