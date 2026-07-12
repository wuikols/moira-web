import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

type Params = { params: Promise<{ fotoId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { fotoId } = await params;

  const permiso = await requirePermission("ficha_tecnica", "read");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para ver la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: foto, error } = await admin
    .from("ficha_tecnica_fotos")
    .select("archivo_path")
    .eq("id", fotoId)
    .single();

  if (error || !foto) {
    return NextResponse.json({ error: "Foto no encontrada" }, { status: 404 });
  }

  const { data: signed, error: signedError } = await admin.storage
    .from("ficha-tecnica")
    .createSignedUrl(foto.archivo_path, 60);

  if (signedError || !signed) {
    return NextResponse.json({ error: "No se pudo generar el link" }, { status: 500 });
  }

  return NextResponse.json({ url: signed.signedUrl });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { fotoId } = await params;

  const permiso = await requirePermission("ficha_tecnica", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data: foto } = await admin
    .from("ficha_tecnica_fotos")
    .select("archivo_path")
    .eq("id", fotoId)
    .single();

  if (foto) {
    await admin.storage.from("ficha-tecnica").remove([foto.archivo_path]);
  }

  const { error } = await admin.from("ficha_tecnica_fotos").delete().eq("id", fotoId);
  if (error) {
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
