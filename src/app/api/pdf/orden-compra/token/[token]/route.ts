import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import OrdenCompraPDF from "@/components/admin/OrdenCompraPDF";
import { getDatosEmpresa } from "@/lib/config-sitio";
import type { OrdenCompra, OcItem } from "@/types";

type Params = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { token } = await params;

  const admin = createAdminClient();
  const { data: oc, error } = await admin
    .from("ordenes_compra")
    .select("*, oc_items(*), proveedor:proveedores(nombre)")
    .eq("token", token)
    .single();

  if (error || !oc) {
    return new NextResponse("No encontrado", { status: 404 });
  }

  const { oc_items, proveedor, ...ocData } = oc as OrdenCompra & {
    oc_items: OcItem[];
    proveedor: { nombre: string };
  };

  const buffer = await renderToBuffer(
    createElement(OrdenCompraPDF, {
      oc: ocData,
      items: oc_items.sort((a, b) => a.orden - b.orden),
      proveedorNombre: proveedor.nombre,
      empresa: (await getDatosEmpresa()) ?? undefined,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }) as any
  );

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="orden-compra.pdf"`,
    },
  });
}
