import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { formatRutCL } from "@/lib/utils";

export async function GET(request: Request) {
  const permiso = await requirePermission("clientes", "read");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para ver clientes" },
      { status: permiso.status }
    );
  }

  const rut = new URL(request.url).searchParams.get("rut")?.trim();
  if (!rut) {
    return NextResponse.json({ error: "Falta el RUT a buscar" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("clientes")
    .select("id, nombre, razon_social, rut, direccion, comuna, giro, telefono, email")
    .eq("rut", formatRutCL(rut))
    .maybeSingle();

  if (error) {
    console.error("Error buscando cliente por RUT:", error);
    return NextResponse.json({ error: "No se pudo buscar" }, { status: 500 });
  }

  return NextResponse.json({ cliente: data ?? null });
}
