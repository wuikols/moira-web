import { NextResponse } from "next/server";
import { getConfiguracionSitio, urlPublicaImagen } from "@/lib/config-sitio";

const DEFAULTS: Record<string, string> = {
  claro: "/images/MoirasProducciones-logoLetraNegra.svg",
  oscuro: "/images/MoirasProducciones-logoLetraBlanca.svg",
};

/**
 * URL estable del logo del sitio: redirige al logo personalizado subido desde
 * el panel, o al original si no hay ninguno. La redirección no se cachea
 * (para que un cambio de logo se vea al instante), pero el archivo destino sí
 * (su URL es única por subida).
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ variante: string }> }
) {
  const { variante } = await params;
  const fallback = DEFAULTS[variante];
  if (!fallback) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const config = await getConfiguracionSitio();
  const path = variante === "claro" ? config?.logo_claro_path : config?.logo_oscuro_path;

  const destino = path ? urlPublicaImagen(path) : new URL(fallback, request.url).toString();

  return NextResponse.redirect(destino, {
    status: 307,
    headers: { "Cache-Control": "no-cache" },
  });
}
