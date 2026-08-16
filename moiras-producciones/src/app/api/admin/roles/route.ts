import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";

const rolSchema = z.object({
  nombre: z.string().trim().min(1),
  descripcion: z.string().trim().optional(),
});

export async function GET() {
  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden ver roles" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("roles")
    .select("id, nombre, es_admin, descripcion, usuarios_crm(count)")
    .order("nombre");

  if (error) {
    console.error("Error listando roles:", error);
    return NextResponse.json({ error: "No se pudieron cargar los roles" }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo administradores pueden crear roles" },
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

  const { data: rol, error } = await admin
    .from("roles")
    .insert({ nombre: parsed.data.nombre, descripcion: parsed.data.descripcion, es_admin: false })
    .select("id")
    .single();

  if (error || !rol) {
    console.error("Error creando rol:", error);
    const mensaje = error?.code === "23505" ? "Ya existe un rol con ese nombre." : "No se pudo crear el rol";
    return NextResponse.json({ error: mensaje }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "rol",
    entidad_id: rol.id,
    tipo: "rol_creado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { nombre: parsed.data.nombre },
  });

  return NextResponse.json({ success: true, id: rol.id });
}
