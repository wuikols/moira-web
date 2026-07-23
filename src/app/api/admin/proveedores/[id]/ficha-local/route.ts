import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const fichaLocalSchema = z.object({
  capacidad_aforo_banquete: z.number().int().nonnegative().optional(),
  capacidad_aforo_teatro: z.number().int().nonnegative().optional(),
  altura_libre_techo: z.number().nonnegative().optional(),
  potencia_electrica_kva: z.number().nonnegative().optional(),
  restricciones_decibeles: z.number().nonnegative().optional(),
  plan_b_clima: z.string().trim().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proveedores", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar proveedores" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = fichaLocalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("proveedor_ficha_local")
    .upsert({ proveedor_id: id, ...parsed.data }, { onConflict: "proveedor_id" });

  if (error) {
    console.error("Error guardando ficha técnica del local:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
