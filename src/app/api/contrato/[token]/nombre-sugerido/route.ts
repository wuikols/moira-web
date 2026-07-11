import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { isValidRutCL, formatRutCL } from "@/lib/utils";

/**
 * Sugerencia de nombre a partir del RUT, vía un rutificador de terceros
 * (scraper del padrón electoral, ver PLAN-copia-pdf-firma-cliente.md §4).
 * No es una fuente oficial — el cliente ya fue advertido y decidió seguir
 * adelante igual, siempre con el nombre editable en el formulario.
 *
 * Regla de diseño no negociable: esta ruta SIEMPRE responde 200 con
 * { nombre: string | null }, nunca un error — si Apify está caído, sin
 * token configurado, sin resultados, o el RUT aún no es válido, el
 * formulario simplemente no recibe sugerencia y el cliente escribe a mano.
 */
const schema = z.object({ rut: z.string().trim().min(1) }).strict();

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ nombre: null });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success || !isValidRutCL(parsed.data.rut)) {
    return NextResponse.json({ nombre: null });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["contrato_nombre_sugerido_intento"])) {
    return NextResponse.json({ nombre: null });
  }

  const { data: contrato } = await admin
    .from("contratos")
    .select("id, estado")
    .eq("token", token)
    .maybeSingle();

  if (!contrato || contrato.estado === "firmado") {
    return NextResponse.json({ nombre: null });
  }

  // Registro liviano solo para que excedeLimiteEnvios tenga algo que contar
  // — no es un evento de auditoría de negocio, es la cuota de esta ruta.
  await admin.from("actividades").insert({
    entidad_tipo: "contrato",
    entidad_id: contrato.id,
    tipo: "contrato_nombre_sugerido_intento",
    actor_tipo: "cliente",
    datos: {},
    ip,
  });

  if (!process.env.APIFY_API_TOKEN) {
    return NextResponse.json({ nombre: null });
  }

  try {
    const actor = process.env.APIFY_ACTOR_RUTIFICADOR ?? "conceai~rutificador-2026";
    const res = await fetch(
      `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${process.env.APIFY_API_TOKEN}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ruts: [formatRutCL(parsed.data.rut)] }),
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!res.ok) return NextResponse.json({ nombre: null });

    const items = (await res.json()) as Array<{ name?: string }>;
    const nombre = items?.[0]?.name ?? null;
    return NextResponse.json({ nombre });
  } catch (err) {
    console.error("Error consultando rutificador (Apify):", err);
    return NextResponse.json({ nombre: null });
  }
}
