import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z.object({
  estado: z
    .enum(["nueva", "en_revision", "cotizacion_enviada", "ganada", "perdida"])
    .optional(),
  notas_internas: z.string().optional(),
  monto_cotizado: z.number().positive().optional(),
  asignado_a: z.string().uuid().nullable().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  // Verificar auth
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("cotizaciones")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("leads", "delete");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para eliminar solicitudes" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();

  const { count: contratosCount } = await admin
    .from("contratos")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  if (contratosCount && contratosCount > 0) {
    return NextResponse.json(
      { error: "No se puede eliminar: esta solicitud ya tiene un contrato asociado." },
      { status: 409 }
    );
  }

  const { count: proyectosCount } = await admin
    .from("proyectos")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  if (proyectosCount && proyectosCount > 0) {
    return NextResponse.json(
      { error: "No se puede eliminar: esta solicitud ya tiene un proyecto asociado." },
      { status: 409 }
    );
  }

  // Sin FK con cascada hacia cotizaciones — hay que limpiarla antes de borrar
  // el lead, o la eliminación falla por integridad referencial.
  await admin.from("consentimientos").delete().eq("lead_id", id);

  const { error } = await admin.from("cotizaciones").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando solicitud:", error);
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: id,
    tipo: "lead_eliminado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
  });

  return NextResponse.json({ success: true });
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({ data });
}
