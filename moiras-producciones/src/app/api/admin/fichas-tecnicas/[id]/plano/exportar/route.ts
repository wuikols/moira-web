import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const bodySchema = z.object({ dataUrl: z.string().startsWith("data:image/png;base64,") }).strict();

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Imagen inválida" }, { status: 400 });
  }

  const base64 = parsed.data.dataUrl.split(",")[1];
  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "La imagen del plano no puede superar 5MB" }, { status: 400 });
  }

  const admin = createAdminClient();
  const path = `${id}/plano.png`;

  const { error: uploadError } = await admin.storage
    .from("ficha-tecnica")
    .upload(path, buffer, { contentType: "image/png", upsert: true });

  if (uploadError) {
    console.error("Error subiendo el plano exportado:", uploadError);
    return NextResponse.json({ error: "No se pudo subir la imagen del plano" }, { status: 500 });
  }

  const { error: updateError } = await admin
    .from("fichas_tecnicas")
    .update({ plano_exportado_path: path, plano_actualizado_en: new Date().toISOString() })
    .eq("id", id);

  if (updateError) {
    console.error("Error guardando la ruta del plano exportado:", updateError);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
