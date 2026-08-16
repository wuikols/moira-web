import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const linkSchema = z.object({
  bodega_item_id: z.string().uuid().nullable(),
  fecha_retiro: z.string().trim().optional().nullable(),
  fecha_devolucion: z.string().trim().optional().nullable(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar la ficha técnica" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = linkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: ociItem, error: itemError } = await admin
    .from("oci_items")
    .select("id, cantidad")
    .eq("id", id)
    .single();

  if (itemError || !ociItem) {
    return NextResponse.json({ error: "Ítem de la ficha técnica no encontrado" }, { status: 404 });
  }

  const { error } = await admin
    .from("oci_items")
    .update({
      bodega_item_id: parsed.data.bodega_item_id,
      fecha_retiro: parsed.data.fecha_retiro || null,
      fecha_devolucion: parsed.data.fecha_devolucion || null,
      estado_devolucion: parsed.data.bodega_item_id ? "pendiente" : null,
    })
    .eq("id", id);

  if (error) {
    console.error("Error vinculando ítem de bodega a la ficha técnica:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  let warning: string | undefined;
  if (parsed.data.bodega_item_id) {
    const { data: bodegaItem } = await admin
      .from("bodega_items")
      .select("stock_total")
      .eq("id", parsed.data.bodega_item_id)
      .single();

    const { data: reservas } = await admin
      .from("oci_items")
      .select("cantidad")
      .eq("bodega_item_id", parsed.data.bodega_item_id)
      .or("estado_devolucion.is.null,estado_devolucion.eq.pendiente");

    if (bodegaItem) {
      const totalReservado = (reservas ?? []).reduce((acc, r) => acc + Number(r.cantidad), 0);
      const disponible = bodegaItem.stock_total - totalReservado;
      if (disponible < 0) {
        warning = `Sobre-reserva: este ítem de bodega quedó con ${Math.abs(disponible)} unidad(es) reservadas de más sobre el stock disponible.`;
      }
    }
  }

  return NextResponse.json({ success: true, warning });
}
