import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";

const rolSchema = z.object({
  nombre: z.string().trim().min(1).optional(),
  descripcion: z.string().trim().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden editar roles" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = rolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: rolActual } = await admin
    .from("roles")
    .select("es_admin")
    .eq("id", id)
    .single();

  if (rolActual?.es_admin) {
    return NextResponse.json(
      { error: "El rol Administrador no es editable" },
      { status: 400 }
    );
  }

  const { error } = await admin.from("roles").update(parsed.data).eq("id", id);

  if (error) {
    console.error("Error editando rol:", error);
    const mensaje = error.code === "23505" ? "Ya existe un rol con ese nombre." : "No se pudo guardar";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rol",
    entidad_id: id,
    tipo: "rol_editado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { cambios: parsed.data },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden eliminar roles" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();

  const { data: rolActual } = await admin
    .from("roles")
    .select("es_admin, nombre")
    .eq("id", id)
    .single();

  if (!rolActual) {
    return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 });
  }

  if (rolActual.es_admin) {
    return NextResponse.json(
      { error: "El rol Administrador no se puede eliminar" },
      { status: 400 }
    );
  }

  const { count } = await admin
    .from("usuarios_crm")
    .select("id", { count: "exact", head: true })
    .eq("rol_id", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `No se puede eliminar: tiene ${count} usuario(s) asignado(s). Reasígnalos a otro rol primero.`,
      },
      { status: 400 }
    );
  }

  await admin.from("rol_permisos").delete().eq("rol_id", id);

  const { error: deleteError } = await admin.from("roles").delete().eq("id", id);
  if (deleteError) {
    console.error("Error eliminando rol:", deleteError);
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rol",
    entidad_id: id,
    tipo: "rol_eliminado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { nombre: rolActual.nombre },
  });

  return NextResponse.json({ success: true });
}
