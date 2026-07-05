import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const respuestaSchema = z.object({
  notas_respuesta: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        precio_cotizado: z.number().min(0),
      })
    )
    .min(1),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("rfqs", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar RFQs" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = respuestaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();

  for (const item of parsed.data.items) {
    const { error } = await admin
      .from("rfq_items")
      .update({ precio_cotizado: item.precio_cotizado })
      .eq("id", item.id)
      .eq("rfq_id", id);
    if (error) {
      console.error("Error actualizando ítem de RFQ:", error);
      return NextResponse.json({ error: "No se pudo guardar el detalle" }, { status: 500 });
    }
  }

  const { error } = await admin
    .from("rfqs")
    .update({
      estado: "respondida",
      respondida_en: new Date().toISOString(),
      notas_respuesta: parsed.data.notas_respuesta,
    })
    .eq("id", id);

  if (error) {
    console.error("Error actualizando RFQ:", error);
    return NextResponse.json({ error: "No se pudo guardar la respuesta" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
