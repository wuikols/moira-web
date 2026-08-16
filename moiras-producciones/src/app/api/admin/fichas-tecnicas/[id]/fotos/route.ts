import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("ficha_tecnica", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar la Ficha Técnica del Evento" },
      { status: permiso.status }
    );
  }

  const formData = await request.formData();
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json({ error: "Adjunta una foto" }, { status: 400 });
  }
  if (archivo.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "La foto no puede superar 10MB" }, { status: 400 });
  }
  if (!archivo.type.startsWith("image/")) {
    return NextResponse.json({ error: "Solo se aceptan imágenes" }, { status: 400 });
  }

  const descripcion = formData.get("descripcion");

  const admin = createAdminClient();
  const extension = archivo.name.split(".").pop() ?? "jpg";
  const path = `${id}/fotos/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await admin.storage
    .from("ficha-tecnica")
    .upload(path, await archivo.arrayBuffer(), { contentType: archivo.type });

  if (uploadError) {
    console.error("Error subiendo foto de la Ficha Técnica del Evento:", uploadError);
    return NextResponse.json({ error: "No se pudo subir la foto" }, { status: 500 });
  }

  const { error: insertError } = await admin.from("ficha_tecnica_fotos").insert({
    ficha_tecnica_id: id,
    archivo_path: path,
    descripcion: typeof descripcion === "string" && descripcion.trim() ? descripcion.trim() : null,
  });

  if (insertError) {
    console.error("Error guardando foto de la Ficha Técnica del Evento:", insertError);
    await admin.storage.from("ficha-tecnica").remove([path]);
    return NextResponse.json({ error: "No se pudo guardar la foto" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
