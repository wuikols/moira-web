import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";
import { RECURSOS_CRM_VALORES, ACCIONES_CRM_VALORES } from "@/config/recursos-crm";

const permisosSchema = z.object({
  permisos: z.array(
    z.object({
      recurso: z.enum(RECURSOS_CRM_VALORES),
      accion: z.enum(ACCIONES_CRM_VALORES),
    })
  ),
});

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden editar permisos" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = permisosSchema.safeParse(body);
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

  if (!rolActual) {
    return NextResponse.json({ error: "Rol no encontrado" }, { status: 404 });
  }

  if (rolActual.es_admin) {
    return NextResponse.json(
      { error: "El rol Administrador tiene todos los permisos siempre — no se edita." },
      { status: 400 }
    );
  }

  const { error: deleteError } = await admin.from("rol_permisos").delete().eq("rol_id", id);
  if (deleteError) {
    console.error("Error limpiando permisos del rol:", deleteError);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  if (parsed.data.permisos.length > 0) {
    const { error: insertError } = await admin.from("rol_permisos").insert(
      parsed.data.permisos.map((p) => ({ rol_id: id, recurso: p.recurso, accion: p.accion }))
    );
    if (insertError) {
      console.error("Error guardando permisos del rol:", insertError);
      return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
    }
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rol",
    entidad_id: id,
    tipo: "permisos_actualizados",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { rol_id: id, total_permisos: parsed.data.permisos.length },
  });

  return NextResponse.json({ success: true });
}
