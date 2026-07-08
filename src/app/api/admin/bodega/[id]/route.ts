import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const bodegaItemSchema = z.object({
  nombre: z.string().trim().min(1),
  categoria: z.string().trim().optional(),
  tipo: z.enum(["activo", "consumible"]),
  stock_minimo: z.number().int().min(0),
  sku: z.string().trim().optional(),
  foto_path: z.string().trim().optional(),
  notas: z.string().trim().optional(),
  activo: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("bodega", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar ítems de bodega" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = bodegaItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("bodega_items")
    .update({
      ...parsed.data,
      sku: parsed.data.sku || undefined,
      foto_path: parsed.data.foto_path || undefined,
    })
    .eq("id", id);

  if (error) {
    console.error("Error actualizando ítem de bodega:", error);
    const mensaje = error.code === "23505" ? "Ese SKU ya está en uso." : "No se pudo guardar";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
