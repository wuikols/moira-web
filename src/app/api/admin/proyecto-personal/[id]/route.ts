import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const editarSchema = z.object({
  rol_en_evento: z.string().trim().min(1).optional(),
  tarifa_acordada: z.number().min(0).optional(),
  estado_pago: z.enum(["pendiente", "pagado"]).optional(),
  notas: z.string().trim().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar el proyecto" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = editarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("proyecto_personal").update(parsed.data).eq("id", id);

  if (error) {
    console.error("Error actualizando asignación de personal:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar el proyecto" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("proyecto_personal").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "No se pudo quitar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
