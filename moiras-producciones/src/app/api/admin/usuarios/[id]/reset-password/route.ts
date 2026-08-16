import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission, generarPasswordTemporal } from "@/lib/crm/auth";

const bodySchema = z.object({
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("usuarios", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para resetear contraseñas" },
      { status: permiso.status }
    );
  }

  let body: unknown = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const esManual = !!parsed.data.password;
  const passwordFinal = parsed.data.password || generarPasswordTemporal();

  const admin = await createAdminClient();
  const { error: authError } = await admin.auth.admin.updateUserById(id, {
    password: passwordFinal,
  });

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  await admin
    .from("usuarios_crm")
    .update({ debe_cambiar_password: !esManual })
    .eq("id", id);

  return NextResponse.json({ passwordTemporal: esManual ? null : passwordFinal });
}
