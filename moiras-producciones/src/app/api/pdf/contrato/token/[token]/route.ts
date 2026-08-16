import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderContratoPdfBuffer } from "@/lib/pdf/render-contrato";

// Ruta pública sin sesión: sin esto, Next puede cachear la primera respuesta
// por token para siempre (Full Route Cache), sirviendo un PDF desactualizado
// (ej. sin el sello "Firma verificada digitalmente") aunque el contrato ya
// se haya firmado. Ver PLAN-copia-pdf-firma-cliente.md §0.3.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;

  const admin = createAdminClient();
  const result = await renderContratoPdfBuffer(admin, token);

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
