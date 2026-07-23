import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { excedeLimiteEnvios } from "@/lib/rate-limit";
import { isValidRutCL, formatRutCL } from "@/lib/utils";
import { renderContratoHtml, hashDocumento } from "@/lib/contratos/plantilla";
import { getDatosEmpresa } from "@/lib/config-sitio";

const rutSchema = z.object({
  rut: z.string().trim().min(1),
  nombre: z.string().trim().min(1).optional(),
  direccion: z.string().trim().min(1).optional(),
  telefono: z.string().trim().min(1).optional(),
  representante: z.string().trim().optional(),
});

type Params = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Params) {
  const { token } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = rutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  if (!isValidRutCL(parsed.data.rut)) {
    return NextResponse.json({ error: "El RUT ingresado no es válido" }, { status: 400 });
  }

  const admin = createAdminClient();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  if (await excedeLimiteEnvios(admin, ip, ["contrato_rut_intento"])) {
    return NextResponse.json(
      { error: "Demasiados intentos. Intenta nuevamente más tarde." },
      { status: 429 }
    );
  }

  const { data: contrato, error } = await admin
    .from("contratos")
    .select("id, estado, monto_total, politica_cancelacion_cliente, propuesta_id, cotizacion_id, ficha_tecnica_id")
    .eq("token", token)
    .single();

  if (error || !contrato) {
    return NextResponse.json({ error: "Contrato no encontrado" }, { status: 404 });
  }

  if (contrato.estado === "firmado") {
    return NextResponse.json({ error: "Este contrato ya fue firmado" }, { status: 409 });
  }

  const rutFormateado = formatRutCL(parsed.data.rut);

  const { data: cotizacion } = await admin
    .from("cotizaciones")
    .select("cliente_id, nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, lugar_evento")
    .eq("id", contrato.cotizacion_id)
    .single();

  if (!cotizacion) {
    return NextResponse.json({ error: "Cotización no encontrada" }, { status: 404 });
  }

  if (cotizacion.cliente_id) {
    const updateData: Record<string, unknown> = { rut: rutFormateado };
    if (parsed.data.direccion) updateData.direccion = parsed.data.direccion;
    if (parsed.data.nombre) updateData.nombre = parsed.data.nombre;
    if (parsed.data.telefono) updateData.telefono = parsed.data.telefono;
    if (parsed.data.representante) updateData.representante = parsed.data.representante;
    await admin.from("clientes").update(updateData).eq("id", cotizacion.cliente_id);
  }

  const { data: propuesta } = await admin
    .from("propuestas")
    .select("numero_version")
    .eq("id", contrato.propuesta_id)
    .single();

  const { data: hitos } = await admin
    .from("contrato_hitos")
    .select("descripcion, monto, fecha_vencimiento")
    .eq("contrato_id", contrato.id)
    .order("orden");

  const { data: fichaItems } = contrato.ficha_tecnica_id
    ? await admin
        .from("ficha_tecnica_items")
        .select("descripcion, cantidad, precio_unitario")
        .eq("ficha_tecnica_id", contrato.ficha_tecnica_id)
        .order("orden")
    : { data: [] };

  const empresa = await getDatosEmpresa();
  if (!empresa) {
    console.error("Faltan los datos legales de la empresa (configuración/env)");
    return NextResponse.json({ error: "No se pudo generar el contrato" }, { status: 500 });
  }

  const html = renderContratoHtml({
    razonSocialProductora: empresa.razonSocial,
    rutProductora: empresa.rut,
    nombreComercialProductora: empresa.nombreComercial,
    direccionProductora: empresa.direccion,
    comunaProductora: empresa.comuna,
    emailProductora: empresa.email,
    representantesLegalesProductora: empresa.representantesLegales,
    cuentasBancariasProductora: empresa.cuentasBancarias,
    fechaContrato: new Date().toISOString(),
    nombreCliente: parsed.data.nombre || cotizacion.nombre_cliente,
    nombrePareja: cotizacion.nombre_pareja ?? undefined,
    rutCliente: rutFormateado,
    direccionCliente: parsed.data.direccion,
    telefonoCliente: parsed.data.telefono,
    representanteLegalCliente: parsed.data.representante,
    numeroPropuesta: contrato.cotizacion_id.slice(0, 8),
    versionPropuesta: propuesta?.numero_version ?? 1,
    tipoEvento: cotizacion.tipo_evento,
    fechaEvento: cotizacion.fecha_evento,
    lugarEvento: cotizacion.lugar_evento,
    montoTotal: contrato.monto_total,
    hitos: hitos ?? [],
    items: (fichaItems ?? []).map((it) => ({
      descripcion: it.descripcion,
      cantidad: it.cantidad,
      precioUnitario: it.precio_unitario,
    })),
    politicaCancelacionCliente: contrato.politica_cancelacion_cliente ?? "",
  });

  const hash = hashDocumento(html);

  const { error: updateError } = await admin
    .from("contratos")
    .update({ contenido_html: html, hash_documento: hash })
    .eq("id", contrato.id);

  if (updateError) {
    console.error("Error guardando el contrato renderizado:", updateError);
    return NextResponse.json({ error: "No se pudo generar el contrato" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
