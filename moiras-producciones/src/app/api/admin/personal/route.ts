import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { isValidRutCL, isValidTelefonoCL } from "@/lib/utils";

const personalSchema = z.object({
  nombre: z.string().trim().min(1),
  rut: z.string().trim().refine((v) => !v || isValidRutCL(v), "RUT inválido").optional(),
  especialidad: z.string().trim().min(1),
  email: z.string().trim().email().optional().or(z.literal("")),
  telefono: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido").optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  tarifa_referencia: z.number().min(0).optional(),
  portfolio_url: z.string().trim().optional(),
  banco: z.string().trim().optional(),
  tipo_cuenta: z.string().trim().optional(),
  numero_cuenta: z.string().trim().optional(),
  notas: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("personal", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear personal freelance" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = personalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("personal_freelance")
    .insert({ ...parsed.data, email: parsed.data.email || undefined })
    .select("id")
    .single();

  if (error) {
    console.error("Error creando personal freelance:", error);
    return NextResponse.json({ error: "No se pudo crear" }, { status: 500 });
  }

  return NextResponse.json({ success: true, id: data.id });
}
