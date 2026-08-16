import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Logo from "@/components/layout/Logo";
import ContratoRutForm from "@/components/ContratoRutForm";
import ContratoOtpForm from "@/components/ContratoOtpForm";
import type { Contrato } from "@/types";

export const metadata: Metadata = {
  title: "Tu contrato",
  robots: { index: false, follow: false },
};

// Sin esto, Next puede cachear la primera visita a este link para siempre
// (Full Route Cache) y no reflejar la firma del cliente en visitas
// posteriores. Ver PLAN-copia-pdf-firma-cliente.md §0.3.
export const revalidate = 0;

type Props = { params: Promise<{ token: string }> };

export default async function ContratoPage({ params }: Props) {
  const { token } = await params;
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("contratos")
    .select("*, cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento, cliente_id)")
    .eq("token", token)
    .single();

  if (error || !data) notFound();

  const { cotizaciones: cotizacion, ...contrato } = data as Contrato & {
    cotizaciones: {
      nombre_cliente: string;
      nombre_pareja?: string;
      tipo_evento: string;
      fecha_evento: string;
      cliente_id?: string;
    };
  };

  let datosCliente:
    | { rut?: string; nombre?: string; razon_social?: string; direccion?: string; telefono?: string }
    | undefined;
  if (cotizacion.cliente_id) {
    const { data: cliente } = await admin
      .from("clientes")
      .select("rut, nombre, razon_social, direccion, telefono")
      .eq("id", cotizacion.cliente_id)
      .maybeSingle();
    if (cliente) datosCliente = cliente;
  }

  return (
    <div className="min-h-[100dvh] bg-muted flex flex-col items-center px-4 py-12">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex justify-center">
          <Logo className="h-20" priority />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">
              Hola {cotizacion.nombre_cliente}
              {cotizacion.nombre_pareja && ` & ${cotizacion.nombre_pareja}`}, este es tu contrato
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {cotizacion.tipo_evento} — {cotizacion.fecha_evento}
            </p>
          </CardHeader>

          {contrato.contenido_html && (
            <CardContent className="flex flex-col gap-4">
              <div
                className="text-sm text-foreground leading-relaxed max-h-[28rem] overflow-y-auto pr-2
                  [&_h1]:text-lg [&_h1]:font-bold [&_h1]:mb-3
                  [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-1.5 [&_h2]:text-primary
                  [&_p]:mb-3 [&_strong]:font-semibold
                  [&_table]:w-full [&_table]:my-2 [&_table]:border-collapse
                  [&_th]:text-left [&_th]:text-xs [&_th]:uppercase [&_th]:text-muted-foreground [&_th]:pb-1.5 [&_th]:border-b [&_th]:border-border
                  [&_td]:py-1.5 [&_td]:border-b [&_td]:border-border [&_td]:text-sm"
                dangerouslySetInnerHTML={{ __html: contrato.contenido_html }}
              />
              <a
                href={`/api/pdf/contrato/token/${token}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                <Download className="h-4 w-4" />
                Descargar PDF
              </a>
            </CardContent>
          )}
        </Card>

        {contrato.estado === "firmado" ? (
          <Card>
            <CardContent className="py-6 text-center">
              <p className="text-foreground font-medium">
                Ya firmaste este contrato. Nuestro equipo se pondrá en contacto contigo para
                coordinar los siguientes pasos.
              </p>
            </CardContent>
          </Card>
        ) : !contrato.contenido_html ? (
          <ContratoRutForm
            token={token}
            rutInicial={datosCliente?.rut}
            nombreInicial={datosCliente?.razon_social || datosCliente?.nombre}
            direccionInicial={datosCliente?.direccion}
            telefonoInicial={datosCliente?.telefono}
          />
        ) : (
          <ContratoOtpForm token={token} />
        )}
      </div>
    </div>
  );
}
