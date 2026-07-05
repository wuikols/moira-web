import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import PropuestaPDF from "@/components/admin/PropuestaPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import type { Propuesta, PropuestaItem } from "@/types";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;

  const admin = createAdminClient();
  const { data: propuesta, error } = await admin
    .from("propuestas")
    .select("*, propuesta_items(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento)")
    .eq("token", token)
    .single();

  if (error || !propuesta) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { cotizaciones: cotizacion, propuesta_items, ...propuestaData } = propuesta as Propuesta & {
    propuesta_items: PropuestaItem[];
    cotizaciones: {
      nombre_cliente: string;
      nombre_pareja?: string;
      tipo_evento: string;
      fecha_evento: string;
    };
  };

  const buffer = await renderToBuffer(
    createElement(PropuestaPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined,
      propuesta: propuestaData,
      items: propuesta_items,
      cotizacion,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="propuesta-v${propuestaData.numero_version}.pdf"`,
    },
  });
}
