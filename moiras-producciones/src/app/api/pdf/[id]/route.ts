import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import CotizacionPDF from "@/components/admin/CotizacionPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import type { Cotizacion } from "@/types";

type Params = { params: Promise<{ id: string }> };
type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Folio tipo AAAAMM + secuencia dentro del mes (ej. 202606001) — la posición
 * de esta cotización entre todas las creadas el mismo mes, ordenadas por
 * fecha de creación. No es un correlativo fiscal SII, es solo un folio
 * legible para el cliente.
 */
async function calcularFolioCotizacion(supabase: SupabaseServerClient, c: Cotizacion): Promise<string> {
  const creada = new Date(c.created_at);
  const inicioMes = new Date(creada.getFullYear(), creada.getMonth(), 1).toISOString();

  const { count } = await supabase
    .from("cotizaciones")
    .select("id", { count: "exact", head: true })
    .gte("created_at", inicioMes)
    .lte("created_at", c.created_at);

  const secuencia = String(count ?? 1).padStart(3, "0");
  const anio = creada.getFullYear();
  const mes = String(creada.getMonth() + 1).padStart(2, "0");
  return `${anio}${mes}${secuencia}`;
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: c, error } = await supabase
    .from("cotizaciones")
    .select("*, ejecutivo:usuarios_crm(nombre_completo, email, celular, telefono_whatsapp, cargo)")
    .eq("id", id)
    .single();

  if (error || !c) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { ejecutivo, ...cotizacionData } = c as Cotizacion & {
    ejecutivo: { nombre_completo: string; email: string; celular?: string; telefono_whatsapp?: string; cargo?: string } | null;
  };

  const folio = await calcularFolioCotizacion(supabase, cotizacionData);

  const buffer = await renderToBuffer(
    createElement(CotizacionPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined,
      cotizacion: cotizacionData,
      ejecutivo: ejecutivo ?? undefined,
      folio,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="solicitud-${id.slice(0, 8)}.pdf"`,
    },
  });
}
