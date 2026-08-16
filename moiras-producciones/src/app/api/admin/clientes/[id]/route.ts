import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission, requireAdmin } from "@/lib/crm/auth";
import { isValidRutCL, formatRutCL, isValidTelefonoCL } from "@/lib/utils";
import { borrarClienteCascada } from "@/lib/crm/borrado-cascada";

const clienteSchema = z.object({
  nombre: z.string().trim().optional(),
  razon_social: z.string().trim().optional(),
  rut: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidRutCL(v), "El RUT ingresado no es válido"),
  giro: z.string().trim().optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  telefono: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido").optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("clientes", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar clientes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = clienteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const datos: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.rut) datos.rut = formatRutCL(parsed.data.rut);
  if (parsed.data.email === "") datos.email = null;

  const admin = createAdminClient();
  const { error } = await admin.from("clientes").update(datos).eq("id", id);

  if (error) {
    console.error("Error actualizando cliente:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

const deleteSchema = z.object({ motivo: z.string().trim().min(1) }).strict();

/**
 * Borrado forzado y total del Cliente, solo Administrador: destruye todas
 * sus Solicitudes/Cotizaciones/Contratos (aunque estén firmados) y todo lo
 * que cuelga de ellos. Sin marcha atrás — el modal de confirmación en el
 * frontend es la única red de seguridad antes de llegar acá.
 */
export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el Administrador puede eliminar clientes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Indica el motivo de la eliminación" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: cliente } = await admin.from("clientes").select("id").eq("id", id).maybeSingle();
  if (!cliente) {
    return NextResponse.json({ error: "Cliente no encontrado" }, { status: 404 });
  }

  await borrarClienteCascada(admin, id);

  return NextResponse.json({ success: true });
}
