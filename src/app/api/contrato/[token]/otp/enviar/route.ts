import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { generarCodigoOtp, hashCodigoOtp, OTP_EXPIRA_MINUTOS } from "@/lib/contratos/otp";
import { buildBaseEmail, getEmailDesignTokens } from "@/lib/email-templates";

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["contrato_otp_solicitado"])) {
    return NextResponse.json(
      { error: "Demasiadas solicitudes de código. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  const { data: contrato, error } = await admin
    .from("contratos")
    .select("id, estado, contenido_html, cotizacion_id")
    .eq("token", token)
    .single();

  if (error || !contrato) {
    return NextResponse.json({ error: "Contrato no encontrado" }, { status: 404 });
  }

  if (contrato.estado === "firmado") {
    return NextResponse.json({ error: "Este contrato ya fue firmado" }, { status: 409 });
  }

  if (!contrato.contenido_html) {
    return NextResponse.json(
      { error: "Primero debes confirmar tu RUT" },
      { status: 400 }
    );
  }

  const { data: cotizacion } = await admin
    .from("cotizaciones")
    .select("email, nombre_cliente")
    .eq("id", contrato.cotizacion_id)
    .single();

  if (!cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  // Invalida cualquier código previo sin usar de este contrato antes de
  // generar uno nuevo, para que nunca queden dos códigos válidos a la vez.
  await admin
    .from("contrato_otps")
    .update({ usado: true })
    .eq("contrato_id", contrato.id)
    .eq("usado", false);

  const codigo = generarCodigoOtp();
  const expiraEn = new Date(Date.now() + OTP_EXPIRA_MINUTOS * 60 * 1000).toISOString();

  const { error: otpError } = await admin.from("contrato_otps").insert({
    contrato_id: contrato.id,
    codigo_hash: hashCodigoOtp(codigo),
    expira_en: expiraEn,
    ip,
  });

  if (otpError) {
    console.error("Error creando código OTP:", otpError);
    return NextResponse.json({ error: "No se pudo generar el código" }, { status: 500 });
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const from = process.env.RESEND_FROM_EMAIL ?? "noreply@moirasproducciones.cl";

    const { primaryColor } = await getEmailDesignTokens();
    const htmlBody = await buildBaseEmail({
      title: "Tu código para firmar el contrato — Moiras Producciones",
      contentHtml: `
        <h1 style="color: ${primaryColor}; margin-top: 0; margin-bottom: 24px; font-size: 24px;">Código de verificación</h1>
        <p style="margin: 0 0 16px;">Hola <strong>${cotizacion.nombre_cliente}</strong>,</p>
        <p style="margin: 0 0 24px;">Tu código de un solo uso para firmar electrónicamente tu contrato es:</p>
        <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
          <span style="font-size:36px; font-weight:bold; letter-spacing:12px; color: ${primaryColor};">${codigo}</span>
        </div>
        <p style="color:#6B7280; font-size:14px; margin: 0;">Este código vence en ${OTP_EXPIRA_MINUTOS} minutos. Si no fuiste tú quien lo solicitó, puedes ignorar este correo de forma segura.</p>
      `,
    });

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: "Tu código para firmar el contrato — Moiras Producciones",
      html: htmlBody,
    });
  } catch (err) {
    console.error("Resend error:", err);
    return NextResponse.json({ error: "No se pudo enviar el código, intenta nuevamente" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
