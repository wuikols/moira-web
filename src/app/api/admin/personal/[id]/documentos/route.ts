import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const TIPOS = ["contrato_prestacion_servicios", "certificado_antecedentes", "otro"] as const;

const metaSchema = z.object({
  tipo: z.enum(TIPOS),
  fecha_emision: z.string().trim().optional(),
  fecha_vencimiento: z.string().trim().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("personal", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar personal freelance" },
      { status: permiso.status }
    );
  }

  const formData = await request.formData();
  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return NextResponse.json({ error: "Adjunta un archivo" }, { status: 400 });
  }
  if (archivo.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "El archivo no puede superar 10MB" }, { status: 400 });
  }

  const parsed = metaSchema.safeParse({
    tipo: formData.get("tipo"),
    fecha_emision: formData.get("fecha_emision") || undefined,
    fecha_vencimiento: formData.get("fecha_vencimiento") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const extension = archivo.name.split(".").pop() ?? "bin";
  const path = `${id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await admin.storage
    .from("personal-documentos")
    .upload(path, await archivo.arrayBuffer(), { contentType: archivo.type });

  if (uploadError) {
    console.error("Error subiendo documento de personal:", uploadError);
    return NextResponse.json({ error: "No se pudo subir el archivo" }, { status: 500 });
  }

  const { error: insertError } = await admin.from("personal_freelance_documentos").insert({
    freelancer_id: id,
    tipo: parsed.data.tipo,
    archivo_path: path,
    fecha_emision: parsed.data.fecha_emision || null,
    fecha_vencimiento: parsed.data.fecha_vencimiento || null,
  });

  if (insertError) {
    console.error("Error guardando documento de personal:", insertError);
    await admin.storage.from("personal-documentos").remove([path]);
    return NextResponse.json({ error: "No se pudo guardar el documento" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
