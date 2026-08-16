import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderPropuestaPdfBuffer } from "@/lib/pdf/render-propuesta";

// Ruta pública sin sesión: sin esto, Next puede cachear la primera respuesta
// por token para siempre (Full Route Cache), sirviendo un PDF desactualizado
// (ej. sin el sello de aprobación) aunque la propuesta ya haya cambiado de
// estado. Ver PLAN-copia-pdf-firma-cliente.md §0.3.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;

  const admin = createAdminClient();
  const result = await renderPropuestaPdfBuffer(admin, token);

  if (!result) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  return new NextResponse(new Uint8Array(result.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
