import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import ContratoPDF from "@/components/admin/ContratoPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { Contrato, ContratoHito } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: contrato, error } = await supabase
    .from("contratos")
    .select(
      "*, contrato_hitos(*), cotizaciones(nombre_cliente, nombre_pareja, email, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento, cliente_id)"
    )
    .eq("id", id)
    .single();

  if (error || !contrato) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { cotizaciones: cotizacion, contrato_hitos, ...contratoData } = contrato as Contrato & {
    contrato_hitos: ContratoHito[];
    cotizaciones: {
      nombre_cliente: string;
      nombre_pareja?: string;
      email?: string;
      tipo_evento: string;
      fecha_evento: string;
      hora_inicio?: string;
      hora_termino?: string;
      lugar_evento: string;
      cliente_id?: string;
    };
  };

  let rutCliente: string | undefined;
  let direccionCliente: string | undefined;
  let telefonoCliente: string | undefined;
  let representanteCliente: string | undefined;
  if (cotizacion.cliente_id) {
    const { data: cliente } = await supabase
      .from("clientes")
      .select("rut, direccion, telefono, representante")
      .eq("id", cotizacion.cliente_id)
      .maybeSingle();
    rutCliente = cliente?.rut ?? undefined;
    direccionCliente = cliente?.direccion ?? undefined;
    telefonoCliente = cliente?.telefono ?? undefined;
    representanteCliente = cliente?.representante ?? undefined;
  }

  const folio = await calcularFolioSecuencial(supabase, "contratos", contratoData.created_at);

  const { data: fichaItems } = contratoData.ficha_tecnica_id
    ? await supabase
        .from("ficha_tecnica_items")
        .select("*")
        .eq("ficha_tecnica_id", contratoData.ficha_tecnica_id)
        .order("orden")
    : { data: [] };

  const buffer = await renderToBuffer(
    createElement(ContratoPDF, {
      contrato: contratoData,
      hitos: contrato_hitos.sort((a, b) => a.orden - b.orden),
      items: fichaItems ?? [],
      cotizacion,
      rutCliente,
      direccionCliente,
      telefonoCliente,
      representanteCliente,
      empresa: (await getDatosEmpresa()) ?? undefined,
      folio,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="contrato-v${contratoData.numero_version}-${id.slice(0, 8)}.pdf"`,
    },
  });
}
