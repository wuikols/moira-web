import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { isValidRutCL, isValidTelefonoCL } from "@/lib/utils";

const proveedorSchema = z.object({
  nombre: z.string().trim().min(1),
  rut: z.string().trim().refine((v) => !v || isValidRutCL(v), "RUT inválido").optional(),
  rubro: z.string().trim().optional(),
  contacto_nombre: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  telefono: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido").optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  notas: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("proveedores", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear proveedores" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = proveedorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("proveedores")
    .insert({ ...parsed.data, email: parsed.data.email || undefined })
    .select("id")
    .single();

  if (error) {
    console.error("Error creando proveedor:", error);
    return NextResponse.json({ error: "No se pudo crear el proveedor" }, { status: 500 });
  }

  return NextResponse.json({ success: true, id: data.id });
}
