import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { isValidTelefonoCL } from "@/lib/utils";

/**
 * Endpoint de auto-edición: cualquier usuario autenticado puede llamarlo,
 * pero SOLO edita su propia fila — el id nunca viene del body, se toma de
 * la sesión. Allowlist deliberadamente angosta (Etapa D9, decisión #9):
 * excluye a propósito rol_id, activo, debe_cambiar_password, email, rut,
 * username, para que este endpoint nunca sea una vía de escalar privilegios.
 */
const patchSchema = z
  .object({
    nombre_completo: z.string().trim().min(1).optional(),
    celular: z.string().trim().nullable().optional().refine((v) => !v || isValidTelefonoCL(v), "Celular inválido"),
    avatar_url: z.string().url().nullable().optional(),
  })
  .strict();

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (Object.keys(parsed.data).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar" }, { status: 400 });
  }

  const admin = await createAdminClient();
  const { data, error } = await admin
    .from("usuarios_crm")
    .update(parsed.data)
    .eq("id", user.id)
    .select("id, nombre_completo, celular, avatar_url")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
