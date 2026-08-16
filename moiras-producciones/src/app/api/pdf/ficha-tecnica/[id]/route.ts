import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import FichaTecnicaPDF from "@/components/admin/pdf/FichaTecnicaPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { FichaTecnicaEvento, FichaTecnicaEventoItem, FichaTecnicaFoto } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: ficha, error } = await supabase
    .from("fichas_tecnicas")
    .select(
      "*, ficha_tecnica_items(*), ficha_tecnica_fotos(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, hora_inicio, hora_termino, lugar_evento)"
    )
    .eq("id", id)
    .single();

  if (error || !ficha) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { cotizaciones: cotizacion, ficha_tecnica_items, ficha_tecnica_fotos, ...fichaData } = ficha as FichaTecnicaEvento & {
    ficha_tecnica_items: FichaTecnicaEventoItem[];
    ficha_tecnica_fotos: FichaTecnicaFoto[];
    cotizaciones: {
      nombre_cliente: string;
      nombre_pareja?: string;
      tipo_evento: string;
      fecha_evento: string;
      hora_inicio?: string;
      hora_termino?: string;
      lugar_evento?: string;
    };
  };

  const folio = await calcularFolioSecuencial(supabase, "fichas_tecnicas", fichaData.created_at);

  let planoImagenUrl: string | undefined;
  if (fichaData.plano_exportado_path) {
    const { data: signed } = await supabase.storage
      .from("ficha-tecnica")
      .createSignedUrl(fichaData.plano_exportado_path, 60);
    planoImagenUrl = signed?.signedUrl;
  }

  const fotos = await Promise.all(
    (ficha_tecnica_fotos ?? []).map(async (foto) => {
      const { data: signed } = await supabase.storage
        .from("ficha-tecnica")
        .createSignedUrl(foto.archivo_path, 60);
      return { url: signed?.signedUrl, descripcion: foto.descripcion };
    })
  );

  const buffer = await renderToBuffer(
    createElement(FichaTecnicaPDF, {
      empresa: (await getDatosEmpresa()) ?? undefined,
      items: (ficha_tecnica_items ?? []).sort((a, b) => a.orden - b.orden),
      notasTecnicas: fichaData.notas_tecnicas,
      cotizacion,
      folio,
      planoImagenUrl,
      fotos: fotos.filter((f) => f.url),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="ficha-tecnica-${id.slice(0, 8)}.pdf"`,
    },
  });
}
