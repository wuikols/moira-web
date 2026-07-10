import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import PropuestaPDF from "@/components/admin/PropuestaPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { Propuesta, PropuestaItem } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: propuesta, error } = await supabase
    .from("propuestas")
    .select(
      "*, propuesta_items(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento, email, telefono, clientes(nombre, razon_social, rut, direccion)), ejecutivo:usuarios_crm(nombre_completo, cargo, email, celular, telefono_whatsapp)"
    )
    .eq("id", id)
    .single();

  if (error || !propuesta) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { cotizaciones: cotizacion, propuesta_items, ejecutivo, ...propuestaData } = propuesta as Propuesta & {
    propuesta_items: PropuestaItem[];
    ejecutivo?: { nombre_completo: string; cargo?: string; email?: string; celular?: string; telefono_whatsapp?: string } | null;
    cotizaciones: {
      nombre_cliente: string;
      nombre_pareja?: string;
      tipo_evento: string;
      fecha_evento: string;
      hora_inicio?: string;
      hora_termino?: string;
      lugar_evento?: string;
      email?: string;
      telefono?: string;
      clientes?: { nombre?: string; razon_social?: string; rut?: string; direccion?: string } | null;
    };
  };

  const folio = await calcularFolioSecuencial(supabase, "propuestas", propuestaData.created_at);

  const buffer = await renderToBuffer(
    createElement(PropuestaPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined,
      propuesta: propuestaData,
      items: propuesta_items,
      cotizacion,
      ejecutivo: ejecutivo ?? undefined,
      folio,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="propuesta-v${propuestaData.numero_version}-${id.slice(0, 8)}.pdf"`,
    },
  });
}
