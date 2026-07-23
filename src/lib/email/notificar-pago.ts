import { Resend } from "resend";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";
import { formatCLP } from "@/lib/utils";
import type { ContactoEjecutivo } from "@/lib/crm/contacto-ejecutivo";
import type { HitoConEstadoPago } from "@/types";

const ESTADO_LABEL: Record<HitoConEstadoPago["estado"], string> = {
  pendiente: "Pendiente",
  parcial: "Abonado parcialmente",
  pagado: "Pagado",
};

/**
 * Correo automático al cliente cada vez que se registra un pago — muestra
 * el estado actualizado de todos los hitos (ya con la cascada aplicada),
 * para que quede claro si el pago completó una cuota, dejó saldo a favor
 * abonado a la siguiente, o todavía falta completar la actual.
 */
export async function notificarPagoRegistrado({
  to,
  nombreCliente,
  montoPago,
  hitos,
  linkVerOnline,
  contacto,
}: {
  to: string;
  nombreCliente: string;
  montoPago: number;
  hitos: HitoConEstadoPago[];
  linkVerOnline: string;
  contacto: ContactoEjecutivo;
}) {
  const { primaryColor, textColor } = await getEmailDesignTokens();

  const filasHitos = hitos
    .map(
      (h) => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB;">${h.descripcion}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; text-align: right;">${formatCLP(h.monto)}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; text-align: right;">${formatCLP(h.montoPagado)}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; text-align: right; font-weight: 600;">${ESTADO_LABEL[h.estado]}</td>
    </tr>`
    )
    .join("");

  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Recibimos tu pago!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>${nombreCliente}</strong>, confirmamos que recibimos tu pago de <strong>${formatCLP(montoPago)}</strong>.</p>
    <p style="margin: 0 0 24px;">Así queda el estado de tus cuotas:</p>
    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
      <thead>
        <tr>
          <th style="text-align: left; padding-bottom: 8px; border-bottom: 2px solid ${primaryColor}; font-size: 13px; color: #6B7280;">Cuota</th>
          <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid ${primaryColor}; font-size: 13px; color: #6B7280;">Monto</th>
          <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid ${primaryColor}; font-size: 13px; color: #6B7280;">Abonado</th>
          <th style="text-align: right; padding-bottom: 8px; border-bottom: 2px solid ${primaryColor}; font-size: 13px; color: #6B7280;">Estado</th>
        </tr>
      </thead>
      <tbody>${filasHitos}</tbody>
    </table>
    ${buildEmailButton("Ver mi contrato", linkVerOnline, primaryColor, textColor)}
    <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 4px; padding: 16px; margin-top: 8px;">
      <p style="margin: 0 0 4px; font-weight: 600;">¿Tienes dudas sobre tu pago?</p>
      <p style="margin: 0;">Escríbele directamente a <strong>${contacto.nombre}</strong>${contacto.telefono ? ` (${contacto.telefono})` : ""} o responde este correo a <a href="mailto:${contacto.email}" style="color: ${primaryColor};">${contacto.email}</a>.</p>
    </div>
    <p style="margin: 24px 0 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  const html = await buildBaseEmail({
    title: "¡Recibimos tu pago!",
    preheader: `Confirmamos tu pago de ${formatCLP(montoPago)}.`,
    contentHtml,
  });

  const resend = new Resend(process.env.RESEND_API_KEY);
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

  await resend.emails.send({
    from,
    to,
    subject: "Confirmamos tu pago — Moiras Producciones",
    html,
  });
}
