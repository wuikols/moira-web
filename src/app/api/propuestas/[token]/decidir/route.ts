import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";

const VIGENCIA_DIAS = 15;

const decisionSchema = z.object({
  decision: z.enum(["aprobar", "rechazar"]),
  motivo: z.string().trim().max(1000).optional(),
});

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = decisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["propuesta_decision_intento"])) {
    return NextResponse.json(
      { error: "Demasiados intentos. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  const { data: propuesta, error } = await admin
    .from("propuestas")
    .select("id, estado, enviada_en")
    .eq("token", token)
    .single();

  if (error || !propuesta) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  if (propuesta.estado === "aprobada" || propuesta.estado === "rechazada") {
    return NextResponse.json(
      { error: "Esta cotización ya fue respondida y no se puede cambiar la decisión." },
      { status: 409 }
    );
  }

  if (propuesta.enviada_en) {
    const vencimiento = new Date(propuesta.enviada_en);
    vencimiento.setDate(vencimiento.getDate() + VIGENCIA_DIAS);
    if (vencimiento < new Date()) {
      return NextResponse.json(
        { error: "Esta cotización ya venció. Contáctanos para recibir una nueva." },
        { status: 410 }
      );
    }
  }

  const nuevoEstado = parsed.data.decision === "aprobar" ? "aprobada" : "rechazada";

  const { error: updateError } = await admin
    .from("propuestas")
    .update({
      estado: nuevoEstado,
      decidida_en: new Date().toISOString(),
      motivo_rechazo: parsed.data.decision === "rechazar" ? parsed.data.motivo || null : null,
    })
    .eq("id", propuesta.id);

  if (updateError) {
    console.error("Error actualizando decisión de propuesta:", updateError);
    return NextResponse.json({ error: "No se pudo registrar tu decisión" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "propuesta",
    entidad_id: propuesta.id,
    tipo: "propuesta_decision_intento",
    actor_tipo: "cliente",
    datos: { decision: parsed.data.decision, motivo: parsed.data.motivo ?? null },
    ip,
  });

  return NextResponse.json({ success: true, estado: nuevoEstado });
}
