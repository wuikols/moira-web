import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/crm/auth";
import { calcularImpactoCotizacion } from "@/lib/crm/borrado-cascada";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requireAdmin();
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Solo el Administrador puede ver esto" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const impacto = await calcularImpactoCotizacion(admin, id);

  return NextResponse.json({ data: impacto });
}
