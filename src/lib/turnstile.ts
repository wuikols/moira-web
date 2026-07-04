const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/**
 * Verifica un token de Cloudflare Turnstile contra la API de Cloudflare.
 * Si TURNSTILE_SECRET_KEY no está configurada, el captcha aún no está
 * activado y se omite la verificación (devuelve true) para no romper los
 * formularios mientras se completa esa configuración.
 */
export async function verificarTurnstile(token: string | undefined, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        secret,
        response: token,
        ...(ip ? { remoteip: ip } : {}),
      }),
    });
    const data = await res.json();
    return data.success === true;
  } catch (err) {
    console.error("Error verificando Turnstile:", err);
    return false;
  }
}
