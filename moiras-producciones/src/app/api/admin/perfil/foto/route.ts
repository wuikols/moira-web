import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

const TIPOS_PERMITIDOS = ["image/png", "image/webp", "image/jpeg"];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Sube la foto de perfil propia al bucket público `imagenes` (ya existe,
 * mismo bucket que usan Bodega/Portafolio/Slider/Logo) bajo
 * perfil/{user_id}/avatar.{ext} — path determinístico, subir una foto
 * nueva sobrescribe la anterior, no quedan archivos huérfanos. No es
 * información sensible (visible para cualquiera del equipo de todas
 * formas, en "Asignado a" y en el dropdown de usuario), así que no
 * necesita el patrón de bucket privado + URL firmada que sí usan los
 * documentos de Proveedores/Personal.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const formData = await request.formData();
  const archivo = formData.get("foto");

  if (!(archivo instanceof File)) {
    return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  }
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
    return NextResponse.json({ error: "Formato no soportado — usa PNG, WebP o JPG" }, { status: 400 });
  }
  if (archivo.size > MAX_BYTES) {
    return NextResponse.json({ error: "La imagen debe pesar menos de 2MB" }, { status: 400 });
  }

  const admin = createAdminClient();
  const extension = archivo.name.split(".").pop() ?? "jpg";
  const path = `perfil/${user.id}/avatar.${extension}`;

  const { error } = await admin.storage
    .from("imagenes")
    .upload(path, await archivo.arrayBuffer(), { contentType: archivo.type, upsert: true });

  if (error) {
    return NextResponse.json({ error: "No se pudo subir la foto" }, { status: 500 });
  }

  // Cache-bust: el path es siempre el mismo (upsert), sin esto el navegador
  // seguiría mostrando la foto vieja cacheada tras reemplazarla.
  const { data } = admin.storage.from("imagenes").getPublicUrl(path);
  const url = `${data.publicUrl}?v=${Date.now()}`;

  const { error: dbError } = await admin
    .from("usuarios_crm")
    .update({ avatar_url: url })
    .eq("id", user.id);

  if (dbError) {
    return NextResponse.json({ error: "Foto subida pero no se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ url });
}
