import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { CONFIG_SITIO_TAG } from "@/lib/config-sitio";
import { getPaleta, esHexValido } from "@/config/paletas";
import { isValidRutCL, isValidTelefonoCL } from "@/lib/utils";

const hexSchema = z.string().refine(esHexValido, "Color inválido (usa formato #RRGGBB)");

const configSchema = z.object({
  paleta_preset: z.string().optional(),
  paleta_custom: z
    .object({ primary: hexSchema, secondary: hexSchema, accent: hexSchema })
    .nullable()
    .optional(),
  nombre_comercial: z.string().trim().min(1).optional(),
  razon_social: z.string().trim().min(1).optional(),
  rut: z.string().trim().min(1).refine((v) => isValidRutCL(v), "El RUT ingresado no es válido").optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  telefono: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido").optional(),
  email_contacto: z.string().trim().email().optional().or(z.literal("")),
  redes_sociales: z
    .object({
      instagram: z.string().trim().url().optional().or(z.literal("")),
      facebook: z.string().trim().url().optional().or(z.literal("")),
      tiktok: z.string().trim().url().optional().or(z.literal("")),
      youtube: z.string().trim().url().optional().or(z.literal("")),
      linkedin: z.string().trim().url().optional().or(z.literal("")),
    })
    .optional(),
  representantes_legales: z
    .array(
      z.object({
        nombre: z.string().trim().min(1),
        rut: z.string().trim().min(1).refine((v) => isValidRutCL(v), "El RUT ingresado no es válido"),
        profesion: z.string().trim().optional(),
        direccion: z.string().trim().optional(),
        comuna: z.string().trim().optional(),
        provincia: z.string().trim().optional(),
        region: z.string().trim().optional(),
      })
    )
    .optional(),
  cuentas_bancarias: z
    .array(
      z.object({
        banco: z.string().trim().min(1),
        tipoCuenta: z.string().trim().min(1),
        numeroCuenta: z.string().trim().min(1),
        emailTransferencias: z.string().trim().email().optional().or(z.literal("")),
      })
    )
    .optional(),
  max_eventos_por_dia: z.number().int().min(1).max(20).optional(),
  horario_atencion: z
    .object({
      comercial: z.array(z.object({ dias: z.string().trim(), horario: z.string().trim() })),
      eventos: z.string().trim(),
    })
    .optional(),
  whatsapp_numeros_notificacion: z
    .array(z.string().trim().refine((v) => isValidTelefonoCL(v), "Teléfono de WhatsApp inválido"))
    .optional(),
});

export async function PATCH(request: Request) {
  const permiso = await requirePermission("configuracion", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el administrador puede editar la configuración" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  if (parsed.data.paleta_preset && !getPaleta(parsed.data.paleta_preset)) {
    return NextResponse.json({ error: "Paleta desconocida" }, { status: 400 });
  }

  // Limpiar strings vacíos de redes para no guardar basura
  const datos: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.redes_sociales) {
    datos.redes_sociales = Object.fromEntries(
      Object.entries(parsed.data.redes_sociales).filter(([, v]) => v)
    );
  }
  if (parsed.data.email_contacto === "") {
    datos.email_contacto = null;
  }

  const admin = createAdminClient();
  const { error } = await admin.from("configuracion_sitio").update(datos).eq("id", 1);

  if (error) {
    console.error("Error guardando configuración:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  revalidateTag(CONFIG_SITIO_TAG, "max");
  return NextResponse.json({ success: true });
}
