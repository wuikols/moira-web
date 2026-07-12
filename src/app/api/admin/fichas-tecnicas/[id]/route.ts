import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z
  .object({
    notas_tecnicas: z.string().trim().optional(),
    ancho_salon_m: z.number().positive().optional(),
    largo_salon_m: z.number().positive().optional(),
  })
  .strict();

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();

  const datos: Record<string, unknown> = {};
  if ("notas_tecnicas" in parsed.data) datos.notas_tecnicas = parsed.data.notas_tecnicas || null;
  if ("ancho_salon_m" in parsed.data) datos.ancho_salon_m = parsed.data.ancho_salon_m;
  if ("largo_salon_m" in parsed.data) datos.largo_salon_m = parsed.data.largo_salon_m;

  const { error } = await admin.from("fichas_tecnicas").update(datos).eq("id", id);

  if (error) {
    console.error("Error actualizando Ficha Técnica del Evento:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
