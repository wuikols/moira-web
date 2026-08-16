import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission, generarPasswordTemporal } from "@/lib/crm/auth";
import { isValidRutCL, formatRutCL, isValidTelefonoCL } from "@/lib/utils";

const crearUsuarioSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "El usuario debe tener al menos 3 caracteres")
    .max(32)
    .regex(/^[a-zA-Z0-9._-]+$/, "Solo letras, números, puntos, guiones y guion bajo"),
  nombre_completo: z.string().trim().min(1, "El nombre es obligatorio"),
  email: z.string().trim().email("Correo inválido"),
  rut: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidRutCL(v), "El RUT ingresado no es válido"),
  telefono_whatsapp: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono de WhatsApp inválido").optional(),
  cargo: z.string().trim().optional(),
  area: z.string().trim().optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  celular: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Celular inválido").optional(),
  rol_id: z.string().uuid("Selecciona un rol"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("usuarios", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear usuarios" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearUsuarioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    username,
    nombre_completo,
    email,
    rut,
    telefono_whatsapp,
    cargo,
    area,
    direccion,
    comuna,
    celular,
    rol_id,
    password,
  } = parsed.data;
  const admin = await createAdminClient();

  const { data: existente } = await admin
    .from("usuarios_crm")
    .select("id")
    .ilike("username", username)
    .maybeSingle();

  if (existente) {
    return NextResponse.json(
      { error: "Ese nombre de usuario ya está en uso" },
      { status: 409 }
    );
  }

  const passwordFinal = password || generarPasswordTemporal();
  const esPasswordManual = !!password;

  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email,
    password: passwordFinal,
    email_confirm: true,
  });

  if (authError || !authUser.user) {
    return NextResponse.json(
      { error: authError?.message ?? "No se pudo crear el usuario" },
      { status: 400 }
    );
  }

  const { error: insertError } = await admin.from("usuarios_crm").insert({
    id: authUser.user.id,
    username,
    nombre_completo,
    email,
    rut: rut ? formatRutCL(rut) : null,
    telefono_whatsapp: telefono_whatsapp || null,
    cargo: cargo || null,
    area: area || null,
    direccion: direccion || null,
    comuna: comuna || null,
    celular: celular || null,
    rol_id,
    activo: true,
    debe_cambiar_password: !esPasswordManual,
  });

  if (insertError) {
    // Evitar dejar una cuenta de auth huérfana si el insert falla
    await admin.auth.admin.deleteUser(authUser.user.id);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json(
    { username, passwordTemporal: esPasswordManual ? null : passwordFinal },
    { status: 201 }
  );
}
