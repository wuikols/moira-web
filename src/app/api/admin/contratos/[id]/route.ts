import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";
import { borrarContratoCascada } from "@/lib/crm/borrado-cascada";

const deleteSchema = z.object({ motivo: z.string().trim().min(1) }).strict();

type Params = { params: Promise<{ id: string }> };

/**
 * Borrado forzado, solo Administrador (no un permiso de rol_permisos como el
 * resto del CRM) — a propósito: borra el contrato aunque esté firmado, junto
 * con su proyecto/OCI/RFQ/OC asociados. El cliente confirmó explícitamente
 * que el Admin puede forzar esto, con advertencia fuerte en el modal antes
 * de llegar acá (ver borrado-cascada.ts).
 */
export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el Administrador puede eliminar contratos" },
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

  const { data: contrato } = await admin.from("contratos").select("id, cotizacion_id").eq("id", id).maybeSingle();
  if (!contrato) {
    return NextResponse.json({ error: "Contrato no encontrado" }, { status: 404 });
  }

  await borrarContratoCascada(admin, id);

  if (contrato.cotizacion_id) {
    await admin.from("actividades").insert({
      entidad_tipo: "lead",
      entidad_id: contrato.cotizacion_id,
      tipo: "contrato_eliminado",
      actor_tipo: "usuario",
      actor_id: permiso.userId,
      datos: { contrato_id: id, motivo: parsed.data.motivo },
    });
  }

  return NextResponse.json({ success: true });
}
