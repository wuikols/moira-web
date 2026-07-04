import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { generarCodigoOtp, hashCodigoOtp, OTP_EXPIRA_MINUTOS } from "@/lib/contratos/otp";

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

    await resend.emails.send({
      from,
      to: cotizacion.email,
      subject: "Tu código para firmar el contrato — Moiras Producciones",
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h1 style="color:#DB2777">Moiras Producciones</h1>
          <p>Hola <strong>${cotizacion.nombre_cliente}</strong>,</p>
          <p>Tu código para firmar el contrato es:</p>
          <p style="text-align:center;margin:24px 0">
            <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#DB2777">${codigo}</span>
          </p>
          <p style="color:#888;font-size:13px">Este código vence en ${OTP_EXPIRA_MINUTOS} minutos. Si no fuiste tú quien lo solicitó, ignora este correo.</p>
        </div>
      `,
    });
  } catch (err) {
    console.error("Resend error:", err);
    return NextResponse.json({ error: "No se pudo enviar el código, intenta nuevamente" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
