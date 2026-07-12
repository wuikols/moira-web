import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const elementoSchema = z.object({
  id: z.string().min(1),
  tipo: z.enum([
    "mesa_redonda",
    "mesa_rectangular",
    "escenario",
    "pista_baile",
    "barra",
    "dj",
    "entrada",
    "muro_led",
    "otro",
  ]),
  x: z.number(),
  y: z.number(),
  ancho: z.number().positive(),
  alto: z.number().positive(),
  rotacion: z.number().min(0).max(359),
  etiqueta: z.string().trim().optional(),
  propiedades: z
    .object({
      moduloAnchoMm: z.number().positive(),
      moduloAltoMm: z.number().positive(),
      columnas: z.number().int().positive(),
      filas: z.number().int().positive(),
    })
    .optional(),
});

const putSchema = z.object({ elementos: z.array(elementoSchema) }).strict();

type Params = { params: Promise<{ id: string }> };

/**
 * A diferencia de los ítems del Anexo A, el plano NUNCA se congela (decisión
 * 7 del cliente en PLAN-ficha-tecnica-evento.md) — sigue editable después
 * de firmado el contrato, porque es información operativa (layout del
 * salón), no la lista de servicios contratados.
 */
export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("ficha_tecnica", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = putSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del plano inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("fichas_tecnicas")
    .update({ plano_elementos: parsed.data.elementos, plano_actualizado_en: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    console.error("Error guardando el plano:", error);
    return NextResponse.json({ error: "No se pudo guardar el plano" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
