import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const bodegaItemSchema = z.object({
  nombre: z.string().trim().min(1),
  categoria: z.string().trim().optional(),
  tipo: z.enum(["activo", "consumible"]),
  stock_minimo: z.number().int().min(0).default(0),
  stock_inicial: z.number().int().min(0).default(0),
  sku: z.string().trim().optional(),
  foto_path: z.string().trim().optional(),
  notas: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("bodega", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear ítems de bodega" },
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

  const { stock_inicial, ...datos } = parsed.data;
  const admin = createAdminClient();

  const { data: item, error } = await admin
    .from("bodega_items")
    .insert({
      ...datos,
      sku: datos.sku || undefined,
      foto_path: datos.foto_path || undefined,
    })
    .select("id")
    .single();

  if (error || !item) {
    console.error("Error creando ítem de bodega:", error);
    const mensaje = error?.code === "23505" ? "Ese SKU ya está en uso." : "No se pudo crear el ítem";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }

  if (stock_inicial > 0) {
    const { error: movError } = await admin.from("bodega_movimientos").insert({
      bodega_item_id: item.id,
      tipo: "entrada",
      cantidad: stock_inicial,
      motivo: "Alta inicial de inventario",
      usuario_id: permiso.userId,
    });

    if (movError) {
      console.error("Error registrando stock inicial:", movError);
      return NextResponse.json(
        { error: "El ítem se creó, pero no se pudo registrar el stock inicial" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ success: true, id: item.id });
}
