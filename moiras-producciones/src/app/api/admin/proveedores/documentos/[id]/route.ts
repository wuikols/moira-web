import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proveedores", "read");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para ver proveedores" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: doc, error } = await admin
    .from("proveedor_documentos")
    .select("archivo_path")
    .eq("id", id)
    .single();

  if (error || !doc) {
    return NextResponse.json({ error: "Documento no encontrado" }, { status: 404 });
  }

  const { data: signed, error: signedError } = await admin.storage
    .from("proveedor-documentos")
    .createSignedUrl(doc.archivo_path, 60);

  if (signedError || !signed) {
    return NextResponse.json({ error: "No se pudo generar el link" }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proveedores", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar proveedores" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: doc } = await admin
    .from("proveedor_documentos")
    .select("archivo_path")
    .eq("id", id)
    .single();

  if (doc) {
    await admin.storage.from("proveedor-documentos").remove([doc.archivo_path]);
  }

  const { error } = await admin.from("proveedor_documentos").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
