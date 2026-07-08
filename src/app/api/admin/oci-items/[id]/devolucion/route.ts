import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const devolucionSchema = z.object({
  estado_devolucion: z.enum(["bueno", "danado", "perdido"]),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para registrar la devolución" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = devolucionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: ociItem, error: itemError } = await admin
    .from("oci_items")
    .select("id, cantidad, bodega_item_id, oci:oci_id(proyecto_id)")
    .eq("id", id)
    .single();

  if (itemError || !ociItem || !ociItem.bodega_item_id) {
    return NextResponse.json(
      { error: "Este ítem no está vinculado a un ítem real de bodega" },
      { status: 400 }
    );
  }

  // Si hay que dar de baja stock, se intenta primero: si falla (p. ej. no hay
  // suficiente stock físico que dar de baja), el ítem de la ficha técnica no
  // queda marcado como resuelto — mejor un error visible que un estado a medias.
  if (parsed.data.estado_devolucion !== "bueno") {
    const proyectoId = (ociItem.oci as unknown as { proyecto_id?: string } | null)?.proyecto_id;
    const { error: movError } = await admin.from("bodega_movimientos").insert({
      bodega_item_id: ociItem.bodega_item_id,
      tipo: parsed.data.estado_devolucion === "danado" ? "dano" : "perdida",
      cantidad: -Math.round(Number(ociItem.cantidad)),
      motivo: "Registrado al devolver desde un proyecto",
      proyecto_id: proyectoId,
      oci_item_id: ociItem.id,
      usuario_id: permiso.userId,
    });

    if (movError) {
      console.error("Error registrando baja de bodega por devolución:", movError);
      const sinStock = movError.code === "23514";
      return NextResponse.json(
        { error: sinStock ? "No hay stock suficiente para dar de baja esa cantidad." : "No se pudo dar de baja el stock" },
        { status: sinStock ? 400 : 500 }
      );
    }
  }

  const { error: updateError } = await admin
    .from("oci_items")
    .update({ estado_devolucion: parsed.data.estado_devolucion })
    .eq("id", id);

  if (updateError) {
    console.error("Error registrando devolución:", updateError);
    return NextResponse.json({ error: "No se pudo registrar la devolución" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
