import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z.object({
  estado_aprobacion: z.enum(["pendiente", "aprobada", "rechazada"]).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar plantillas" },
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
  const { error } = await admin.from("whatsapp_plantillas").update(parsed.data).eq("id", id);

  if (error) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para eliminar plantillas" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("whatsapp_plantillas").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
