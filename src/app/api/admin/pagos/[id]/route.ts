import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("pagos", "read");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para ver pagos" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: pago, error } = await admin
    .from("pagos")
    .select("comprobante_path")
    .eq("id", id)
    .single();

  if (error || !pago?.comprobante_path) {
    return NextResponse.json({ error: "Comprobante no encontrado" }, { status: 404 });
  }

  const { data: signed, error: signedError } = await admin.storage
    .from("pagos-comprobantes")
    .createSignedUrl(pago.comprobante_path, 60);

  if (signedError || !signed) {
    return NextResponse.json({ error: "No se pudo generar el link" }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("pagos", "delete");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para eliminar pagos" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: pago } = await admin
    .from("pagos")
    .select("comprobante_path, contrato_id, monto")
    .eq("id", id)
    .single();

  if (pago?.comprobante_path) {
    await admin.storage.from("pagos-comprobantes").remove([pago.comprobante_path]);
  }

  const { error } = await admin.from("pagos").delete().eq("id", id);
  if (error) {
    console.error("Error eliminando pago:", error);
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  if (pago) {
    await admin.from("actividades").insert({
      entidad_tipo: "contrato",
      entidad_id: pago.contrato_id,
      tipo: "pago_eliminado",
      actor_tipo: "usuario",
      actor_id: permiso.userId,
      datos: { monto: pago.monto },
    });
  }

  return NextResponse.json({ success: true });
}
