import { getConfiguracionSitio, getLogosSitio } from "@/lib/config-sitio";
import { getPaleta, PALETA_DEFAULT_SLUG } from "@/config/paletas";
import { foregroundPara } from "@/config/paletas";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

export async function getEmailDesignTokens() {
  const config = await getConfiguracionSitio();
  const logos = await getLogosSitio();
  
  let primaryColor = "#DB2777";
  const logoUrl = logos.claro || `${SITE_URL}/images/MoirasProducciones-logoLetraNegra.svg`;
  const nombreEmpresa = config?.nombre_comercial ?? "Moiras Producciones";
  
  if (config?.paleta_custom?.primary) {
    primaryColor = config.paleta_custom.primary;
  } else if (config?.paleta_preset) {
    const preset = getPaleta(config.paleta_preset);
    if (preset) {
      primaryColor = preset.claro.primary;
    }
  } else {
    // default
    const preset = getPaleta(PALETA_DEFAULT_SLUG);
    if (preset) primaryColor = preset.claro.primary;
  }

  const textColor = foregroundPara(primaryColor);
  
  return { primaryColor, textColor, logoUrl, nombreEmpresa };
}

export async function buildBaseEmail({
  title,
  preheader,
  contentHtml,
  footerHtml
}: {
  title: string;
  preheader?: string;
  contentHtml: string;
  footerHtml?: string;
}) {
  const { primaryColor, logoUrl, nombreEmpresa } = await getEmailDesignTokens();
  
  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #F9FAFB; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1F2937;">
      <!-- Preheader (Hidden) -->
      ${preheader ? `<div style="display: none; max-height: 0px; overflow: hidden; mso-hide: all; visibility: hidden;">${preheader}</div>` : ''}
      
      <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F9FAFB; padding: 40px 20px;">
        <tr>
          <td align="center">
            <!-- Email Container -->
            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF; border-radius: 12px; border: 1px solid #E5E7EB; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
              <!-- Header -->
              <tr>
                <td align="center" style="padding: 16px 24px; border-bottom: 1px solid #F3F4F6;">
                  <img src="${logoUrl}" alt="${nombreEmpresa}" style="max-height: 70px; max-width: 280px; height: auto; display: block;" />
                </td>
              </tr>
              <!-- Content -->
              <tr>
                <td style="padding: 40px 32px; font-size: 16px; line-height: 1.6; color: #374151;">
                  ${contentHtml}
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="background-color: #F9FAFB; padding: 32px; border-top: 1px solid #F3F4F6; text-align: center;">
                  ${footerHtml ? `<div style="margin-bottom: 16px;">${footerHtml}</div>` : ''}
                  <p style="margin: 0; font-size: 13px; color: #6B7280; line-height: 1.5;">
                    &copy; ${new Date().getFullYear()} ${nombreEmpresa}. Todos los derechos reservados.<br>
                    <a href="${SITE_URL}" style="color: ${primaryColor}; text-decoration: none; font-weight: 500;">${SITE_URL.replace('https://', '')}</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export function buildEmailButton(text: string, url: string, primaryColor: string, textColor: string) {
  return `
    <table width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center" style="padding: 24px 0;">
          <a href="${url}" style="background-color: ${primaryColor}; color: ${textColor}; display: inline-block; padding: 14px 32px; font-weight: 600; text-decoration: none; border-radius: 8px; font-size: 16px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            ${text}
          </a>
        </td>
      </tr>
    </table>
  `;
}
