import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import ContratoPDF from "@/components/admin/ContratoPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { Contrato, ContratoHito, FichaTecnicaEventoItem } from "@/types";

type CotizacionContrato = {
  nombre_cliente: string;
  nombre_pareja?: string;
  tipo_evento: string;
  fecha_evento: string;
  hora_inicio?: string;
  hora_termino?: string;
  lugar_evento: string;
  email?: string;
  cliente_id?: string;
  asignado_a?: string | null;
};

export interface ContratoPdfResult {
  buffer: Buffer;
  filename: string;
  contrato: Contrato;
  cotizacion: CotizacionContrato;
}

/**
 * Busca un contrato por token, arma sus props y renderiza el PDF a Buffer.
 * Compartido entre la ruta de descarga pública y el envío de copia por
 * correo al firmar — misma consulta y mismo render que ya estaban en
 * /api/pdf/contrato/token/[token]/route.ts, movidos acá para no duplicar.
 */
export async function renderContratoPdfBuffer(
  admin: SupabaseClient,
  token: string
): Promise<ContratoPdfResult | null> {
  const { data: contrato, error } = await admin
    .from("contratos")
    .select(
      "*, contrato_hitos(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento, email, cliente_id, asignado_a)"
    )
    .eq("token", token)
    .single();

  if (error || !contrato) return null;

  const { cotizaciones: cotizacion, contrato_hitos, ...contratoData } = contrato as Contrato & {
    contrato_hitos: ContratoHito[];
    cotizaciones: CotizacionContrato;
  };

  let rutCliente: string | undefined;
  let direccionCliente: string | undefined;
  let telefonoCliente: string | undefined;
  let representanteCliente: string | undefined;
  if (cotizacion.cliente_id) {
    const { data: cliente } = await admin
      .from("clientes")
      .select("rut, direccion, telefono, representante")
      .eq("id", cotizacion.cliente_id)
      .maybeSingle();
    rutCliente = cliente?.rut ?? undefined;
    direccionCliente = cliente?.direccion ?? undefined;
    telefonoCliente = cliente?.telefono ?? undefined;
    representanteCliente = cliente?.representante ?? undefined;
  }

  const folio = await calcularFolioSecuencial(admin, "contratos", contratoData.created_at);

  const { data: fichaItems } = contratoData.ficha_tecnica_id
    ? await admin
        .from("ficha_tecnica_items")
        .select("*")
        .eq("ficha_tecnica_id", contratoData.ficha_tecnica_id)
        .order("orden")
    : { data: [] as FichaTecnicaEventoItem[] };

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

  return {
    buffer,
    filename: `contrato-v${contratoData.numero_version}.pdf`,
    contrato: contratoData,
    cotizacion,
  };
}
