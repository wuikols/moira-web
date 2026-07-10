import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import OrdenCompraPDF from "@/components/admin/OrdenCompraPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import { calcularFolioSecuencial } from "@/lib/pdf-folio";
import type { OrdenCompra, OcItem } from "@/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse("No autorizado", { status: 401 });
  }

  const { data: oc, error } = await supabase
    .from("ordenes_compra")
    .select("*, oc_items(*), proveedor:proveedores(nombre, rut, contacto_nombre, email, telefono, direccion)")
    .eq("id", id)
    .single();

  if (error || !oc) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { oc_items, proveedor, ...ocData } = oc as OrdenCompra & {
    oc_items: OcItem[];
    proveedor: { nombre: string; rut?: string; contacto_nombre?: string; email?: string; telefono?: string; direccion?: string };
  };

  const folio = await calcularFolioSecuencial(supabase, "ordenes_compra", ocData.created_at);

  const buffer = await renderToBuffer(
    createElement(OrdenCompraPDF, {
      oc: ocData,
      items: oc_items.sort((a, b) => a.orden - b.orden),
      proveedor,
      empresa: (await getDatosEmpresa()) ?? undefined,
      folio,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="orden-compra-${id.slice(0, 8)}.pdf"`,
    },
  });
}
