import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { isValidRutCL, formatRutCL } from "@/lib/utils";

/**
 * Sugerencia de nombre a partir del RUT, vía un rutificador de terceros
 * (scraper de registros públicos, ver PLAN-copia-pdf-firma-cliente.md §4).
 * No es una fuente oficial — el cliente ya fue advertido y decidió seguir
 * adelante igual, siempre con el nombre editable en el formulario.
 *
 * Asíncrono a propósito: el actor de Apify (`run-sync-get-dataset-items`)
 * tarda ~30s de punta a punta en la práctica (scraping con proxy, medido en
 * producción) — muy por encima de cualquier límite razonable de una función
 * serverless síncrona. POST inicia el run y devuelve enseguida su runId; el
 * cliente hace polling a GET hasta que el resultado esté listo o desista.
 *
 * Regla de diseño no negociable: ambos métodos SIEMPRE responden 200, nunca
 * un error — si Apify está caído, sin token configurado, sin resultados, o
 * el RUT aún no es válido, el formulario simplemente no recibe sugerencia y
 * el cliente escribe su nombre a mano.
 */
const ACTOR_DEFECTO = "scraperschile~rutificador";

const postSchema = z.object({ rut: z.string().trim().min(1) }).strict();

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ runId: null, nombre: null });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success || !isValidRutCL(parsed.data.rut)) {
    return NextResponse.json({ runId: null, nombre: null });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["contrato_nombre_sugerido_intento"])) {
    return NextResponse.json({ runId: null, nombre: null });
  }

  const { data: contrato } = await admin
    .from("contratos")
    .select("id, estado")
    .eq("token", token)
    .maybeSingle();

  if (!contrato || contrato.estado === "firmado") {
    return NextResponse.json({ runId: null, nombre: null });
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
    return NextResponse.json({ runId: null, nombre: null });
  }

  try {
    const actor = process.env.APIFY_ACTOR_RUTIFICADOR ?? ACTOR_DEFECTO;
    const res = await fetch(`https://api.apify.com/v2/acts/${actor}/runs?token=${process.env.APIFY_API_TOKEN}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        queries: [{ searchType: "rut", term: formatRutCL(parsed.data.rut) }],
        allowPartialResults: true,
        proxyAttempts: 1,
        timeoutSecs: 5,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) return NextResponse.json({ runId: null, nombre: null });

    const data = (await res.json()) as { data?: { id?: string } };
    const runId = data.data?.id ?? null;
    return NextResponse.json({ runId, nombre: null });
  } catch (err) {
    console.error("Error iniciando el run del rutificador (Apify):", err);
    return NextResponse.json({ runId: null, nombre: null });
  }
}

const getSchema = z.object({ runId: z.string().trim().min(1) });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = getSchema.safeParse({ runId: url.searchParams.get("runId") });
  if (!parsed.success || !process.env.APIFY_API_TOKEN) {
    return NextResponse.json({ estado: "listo", nombre: null });
  }

  try {
    const resEstado = await fetch(
      `https://api.apify.com/v2/actor-runs/${parsed.data.runId}?token=${process.env.APIFY_API_TOKEN}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!resEstado.ok) return NextResponse.json({ estado: "listo", nombre: null });

    const runData = (await resEstado.json()) as {
      data?: { status?: string; defaultDatasetId?: string };
    };
    const status = runData.data?.status;

    if (status === "RUNNING" || status === "READY") {
      return NextResponse.json({ estado: "pendiente", nombre: null });
    }

    if (status !== "SUCCEEDED" || !runData.data?.defaultDatasetId) {
      return NextResponse.json({ estado: "listo", nombre: null });
    }

    const resItems = await fetch(
      `https://api.apify.com/v2/datasets/${runData.data.defaultDatasetId}/items?token=${process.env.APIFY_API_TOKEN}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!resItems.ok) return NextResponse.json({ estado: "listo", nombre: null });

    const items = (await resItems.json()) as Array<{ status?: string; name?: string }>;
    const nombre = items?.[0]?.status === "success" ? (items[0].name ?? null) : null;
    return NextResponse.json({ estado: "listo", nombre });
  } catch (err) {
    console.error("Error consultando el estado del run del rutificador (Apify):", err);
    return NextResponse.json({ estado: "listo", nombre: null });
  }
}
