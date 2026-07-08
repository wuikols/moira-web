import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const movimientoSchema = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("ajuste"),
    nuevo_stock_total: z.number().int().min(0),
    motivo: z.string().trim().optional(),
  }),
  z.object({
    tipo: z.enum(["entrada", "salida", "dano", "perdida"]),
    cantidad: z.number().int().min(1),
    motivo: z.string().trim().optional(),
    proyecto_id: z.string().uuid().optional(),
  }),
]);

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("bodega", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para registrar movimientos de bodega" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = movimientoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: item, error: itemError } = await admin
    .from("bodega_items")
    .select("id, stock_total")
    .eq("id", id)
    .single();

  if (itemError || !item) {
    return NextResponse.json({ error: "Ítem de bodega no encontrado" }, { status: 404 });
  }

  let cantidadFinal: number;
  let motivo: string | undefined;
  let proyectoId: string | undefined;

  if (parsed.data.tipo === "ajuste") {
    cantidadFinal = parsed.data.nuevo_stock_total - item.stock_total;
    motivo = parsed.data.motivo || "Ajuste de inventario";
    if (cantidadFinal === 0) {
      return NextResponse.json(
        { error: "El nuevo total es igual al stock actual, no hay nada que ajustar." },
        { status: 400 }
      );
    }
  } else {
    const signo = parsed.data.tipo === "entrada" ? 1 : -1;
    cantidadFinal = signo * parsed.data.cantidad;
    motivo = parsed.data.motivo;
    proyectoId = parsed.data.proyecto_id;
  }

  const { error: movError } = await admin.from("bodega_movimientos").insert({
    bodega_item_id: id,
    tipo: parsed.data.tipo,
    cantidad: cantidadFinal,
    motivo,
    proyecto_id: proyectoId,
    usuario_id: permiso.userId,
  });

  if (movError) {
    console.error("Error registrando movimiento de bodega:", movError);
    const sinStock = movError.code === "23514";
    return NextResponse.json(
      { error: sinStock ? "No hay stock suficiente para ese movimiento." : "No se pudo registrar el movimiento" },
      { status: sinStock ? 400 : 500 }
    );
  }

  return NextResponse.json({ success: true });
}
