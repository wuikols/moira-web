import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const estadoSchema = z.object({
  estado: z.enum(["confirmada", "cancelada"]),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("ordenes_compra", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar órdenes de compra" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = estadoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("ordenes_compra")
    .update({
      estado: parsed.data.estado,
      confirmada_en: parsed.data.estado === "confirmada" ? new Date().toISOString() : undefined,
    })
    .eq("id", id);

  if (error) {
    console.error("Error actualizando orden de compra:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
