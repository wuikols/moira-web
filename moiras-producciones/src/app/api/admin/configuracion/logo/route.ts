import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { CONFIG_SITIO_TAG } from "@/lib/config-sitio";

const TIPOS_PERMITIDOS = ["image/png", "image/svg+xml", "image/webp", "image/jpeg"];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Sube las dos variantes del logo (fondo claro y fondo oscuro) al bucket
 * público `imagenes` bajo branding/, con nombre único para reventar cachés
 * de CDN, y guarda las rutas en configuracion_sitio.
 */
export async function POST(request: Request) {
  const permiso = await requirePermission("configuracion", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el administrador puede cambiar el logo" },
      { status: permiso.status }
    );
  }

  const formData = await request.formData();
  const logoClaro = formData.get("logo_claro");
  const logoOscuro = formData.get("logo_oscuro");

  if (!(logoClaro instanceof File) || !(logoOscuro instanceof File)) {
    return NextResponse.json(
      { error: "Sube ambas versiones del logo (fondo claro y fondo oscuro)" },
      { status: 400 }
    );
  }

  for (const archivo of [logoClaro, logoOscuro]) {
    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
      return NextResponse.json(
        { error: "Formato no soportado — usa PNG, SVG, WebP o JPG" },
        { status: 400 }
      );
    }
    if (archivo.size > MAX_BYTES) {
      return NextResponse.json({ error: "Cada logo debe pesar menos de 2MB" }, { status: 400 });
    }
  }

  const admin = createAdminClient();
  const timestamp = Date.now();

  const subir = async (archivo: File, variante: "claro" | "oscuro") => {
    const extension = archivo.type === "image/svg+xml" ? "svg" : (archivo.name.split(".").pop() ?? "png");
    const path = `branding/logo-${variante}-${timestamp}.${extension}`;
    const { error } = await admin.storage
      .from("imagenes")
      .upload(path, await archivo.arrayBuffer(), { contentType: archivo.type });
    if (error) throw error;
    return path;
  };

  let pathClaro: string;
  let pathOscuro: string;
  try {
    pathClaro = await subir(logoClaro, "claro");
    pathOscuro = await subir(logoOscuro, "oscuro");
  } catch (err) {
    console.error("Error subiendo logos:", err);
    return NextResponse.json({ error: "No se pudieron subir los archivos" }, { status: 500 });
  }

  const { error } = await admin
    .from("configuracion_sitio")
    .update({ logo_claro_path: pathClaro, logo_oscuro_path: pathOscuro })
    .eq("id", 1);

  if (error) {
    console.error("Error guardando rutas de logo:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  revalidateTag(CONFIG_SITIO_TAG, "max");
  return NextResponse.json({ success: true });
}

/** Restaura el logo original (borra los personalizados de la configuración). */
export async function DELETE() {
  const permiso = await requirePermission("configuracion", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el administrador puede cambiar el logo" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("configuracion_sitio")
    .update({ logo_claro_path: null, logo_oscuro_path: null })
    .eq("id", 1);

  if (error) {
    return NextResponse.json({ error: "No se pudo restaurar" }, { status: 500 });
  }

  revalidateTag(CONFIG_SITIO_TAG, "max");
  return NextResponse.json({ success: true });
}
