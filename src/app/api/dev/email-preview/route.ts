import { NextResponse } from "next/server";
import { buildBaseEmail, buildEmailButton, getEmailDesignTokens } from "@/lib/email-templates";

export const dynamic = 'force-dynamic';

export async function GET() {
  const { primaryColor, textColor } = await getEmailDesignTokens();
  
  // Aquí creamos una vista previa simulando el correo de una Propuesta Comercial
  const contentHtml = `
    <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">¡Ya tenemos tu propuesta!</h1>
    <p style="margin: 0 0 16px;">Hola <strong>María & Juan</strong>,</p>
    <p style="margin: 0 0 24px;">Hemos preparado con mucho cariño el detalle de tu propuesta. El total estimado es de <strong>$1.500.000</strong>.</p>
    
    <div style="background-color: #FDF2F8; border-left: 4px solid ${primaryColor}; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
      <p style="margin: 0; font-style: italic;">Nos encanta la idea de hacer la boda con temática rústica. Adjuntamos las opciones de decoración e iluminación que conversamos por teléfono.</p>
    </div>
    
    <p style="margin: 0 0 16px;">Puedes revisar el detalle completo, incluyendo todos los servicios, y aprobarla o rechazarla directamente desde el siguiente enlace:</p>
    
    ${buildEmailButton("Ver propuesta completa", "#", primaryColor, textColor)}
    
    <p style="margin: 0 0 24px; color: #6B7280; font-size: 14px;">Esta propuesta tiene una vigencia de 15 días desde su envío.</p>
    <p style="margin: 0;">Con cariño,<br><strong>Equipo Moiras Producciones</strong></p>
  `;

  const html = await buildBaseEmail({
    title: "Tu propuesta — Moiras Producciones",
    preheader: "Revisa el detalle y presupuesto para tu evento.",
    contentHtml,
  });

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
