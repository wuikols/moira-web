import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { isValidRutCL, formatRutCL, isValidTelefonoCL } from "@/lib/utils";

const patchSchema = z.object({
  nombre_completo: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  rut: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => !v || isValidRutCL(v), "El RUT ingresado no es válido")
    .transform((v) => (v ? formatRutCL(v) : v)),
  telefono_whatsapp: z.string().trim().nullable().optional().refine((v) => !v || isValidTelefonoCL(v), "Teléfono de WhatsApp inválido"),
  cargo: z.string().trim().nullable().optional(),
  area: z.string().trim().nullable().optional(),
  direccion: z.string().trim().nullable().optional(),
  comuna: z.string().trim().nullable().optional(),
  celular: z.string().trim().nullable().optional().refine((v) => !v || isValidTelefonoCL(v), "Celular inválido"),
  rol_id: z.string().uuid().optional(),
  activo: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("usuarios", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar usuarios" },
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
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar" }, { status: 400 });
  }

  const admin = await createAdminClient();

  if (parsed.data.email) {
    const { error: authError } = await admin.auth.admin.updateUserById(id, {
      email: parsed.data.email,
      email_confirm: true,
    });
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }
  }

  const { data, error } = await admin
    .from("usuarios_crm")
    .update(parsed.data)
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

  const permiso = await requirePermission("usuarios", "delete");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para eliminar usuarios" },
      { status: permiso.status }
    );
  }

  if (id === permiso.userId) {
    return NextResponse.json(
      { error: "No puedes eliminar tu propia cuenta" },
      { status: 400 }
    );
  }

  const admin = await createAdminClient();

  const { data: objetivo } = await admin
    .from("usuarios_crm")
    .select("rol:roles(es_admin)")
    .eq("id", id)
    .single();

  const esAdminObjetivo = !!(objetivo?.rol as { es_admin?: boolean } | null)?.es_admin;

  if (esAdminObjetivo) {
    const { count } = await admin
      .from("usuarios_crm")
      .select("id, rol:roles!inner(es_admin)", { count: "exact", head: true })
      .eq("rol.es_admin", true)
      .eq("activo", true);

    if ((count ?? 0) <= 1) {
      return NextResponse.json(
        { error: "No puedes eliminar al único administrador del sistema" },
        { status: 400 }
      );
    }
  }

  const { error: deleteError } = await admin.from("usuarios_crm").delete().eq("id", id);
  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  await admin.auth.admin.deleteUser(id);

  return NextResponse.json({ success: true });
}
