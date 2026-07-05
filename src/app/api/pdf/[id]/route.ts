import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import CotizacionPDF from "@/components/admin/CotizacionPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import type { Cotizacion } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: c, error } = await supabase
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .single<Cotizacion>();

  if (error || !c) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const buffer = await renderToBuffer(createElement(CotizacionPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined, cotizacion: c }) as any);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cotizacion-${id.slice(0, 8)}.pdf"`,
    },
  });
}
