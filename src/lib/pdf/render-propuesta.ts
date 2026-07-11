import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import PropuestaPDF from "@/components/admin/PropuestaPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { Propuesta, PropuestaItem } from "@/types";

type CotizacionPropuesta = {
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

type EjecutivoPropuesta = {
  nombre_completo: string;
  cargo?: string;
  email?: string;
  celular?: string;
  telefono_whatsapp?: string;
} | null;

export interface PropuestaPdfResult {
  buffer: Buffer;
  filename: string;
  propuesta: Propuesta;
  cotizacion: CotizacionPropuesta;
  ejecutivo: EjecutivoPropuesta;
}

/**
 * Busca una propuesta por token, arma sus props y renderiza el PDF a Buffer.
 * Compartido entre la ruta de descarga pública y el envío de copia por
 * correo al aprobar — misma consulta y mismo render que ya estaban en
 * /api/pdf/propuesta/token/[token]/route.ts, movidos acá para no duplicar.
 */
export async function renderPropuestaPdfBuffer(
  admin: SupabaseClient,
  token: string
): Promise<PropuestaPdfResult | null> {
  const { data: propuesta, error } = await admin
    .from("propuestas")
    .select(
      "*, propuesta_items(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento, email, telefono, clientes(nombre, razon_social, rut, direccion)), ejecutivo:usuarios_crm(nombre_completo, cargo, email, celular, telefono_whatsapp)"
    )
    .eq("token", token)
    .single();

  if (error || !propuesta) return null;

  const { cotizaciones: cotizacion, propuesta_items, ejecutivo, ...propuestaData } = propuesta as Propuesta & {
    propuesta_items: PropuestaItem[];
    ejecutivo: EjecutivoPropuesta;
    cotizaciones: CotizacionPropuesta;
  };

  const folio = await calcularFolioSecuencial(admin, "propuestas", propuestaData.created_at);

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

  return {
    buffer,
    filename: `propuesta-v${propuestaData.numero_version}.pdf`,
    propuesta: propuestaData,
    cotizacion,
    ejecutivo,
  };
}
