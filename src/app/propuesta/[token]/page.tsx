import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Logo from "@/components/layout/Logo";
import { formatCLP, formatDate } from "@/lib/utils";
import PropuestaDecisionButtons from "@/components/PropuestaDecisionButtons";
import type { Propuesta, PropuestaItem } from "@/types";

const VIGENCIA_DIAS = 15;

export const metadata: Metadata = {
  title: "Tu cotización",
  robots: { index: false, follow: false },
};

// Sin esto, Next puede cachear la primera visita a este link para siempre
// (Full Route Cache) y no reflejar la aprobación/rechazo del cliente en
// visitas posteriores. Ver PLAN-copia-pdf-firma-cliente.md §0.3.
export const revalidate = 0;

type Props = { params: Promise<{ token: string }> };

export default async function PropuestaDecisionPage({ params }: Props) {
  const { token } = await params;
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("propuestas")
    .select("*, propuesta_items(*), cotizaciones(nombre_cliente, nombre_pareja, tipo_evento, fecha_evento)")
    .eq("token", token)
    .single();

  if (error || !data) notFound();

  const { cotizaciones: cotizacion, propuesta_items, ...propuesta } = data as Propuesta & {
    propuesta_items: PropuestaItem[];
    cotizaciones: { nombre_cliente: string; nombre_pareja?: string; tipo_evento: string; fecha_evento: string };
  };

  // Primera vez que se abre: marcar como vista.
  if (propuesta.estado === "enviada") {
    await admin
      .from("propuestas")
      .update({ estado: "vista", vista_en: new Date().toISOString() })
      .eq("id", propuesta.id);
    propuesta.estado = "vista";
  }

  const items = [...propuesta_items].sort((a, b) => a.orden - b.orden);

  let vencida = false;
  if (propuesta.enviada_en) {
    const vencimiento = new Date(propuesta.enviada_en);
    vencimiento.setDate(vencimiento.getDate() + VIGENCIA_DIAS);
    vencida = vencimiento < new Date();
  }

  const yaDecidida = propuesta.estado === "aprobada" || propuesta.estado === "rechazada";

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
              {cotizacion.nombre_pareja && ` & ${cotizacion.nombre_pareja}`}, esta es tu cotización
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {cotizacion.tipo_evento} — {cotizacion.fecha_evento}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {propuesta.mensaje_cliente && (
              <p className="text-sm bg-primary/5 rounded-lg p-4 text-foreground leading-relaxed">
                {propuesta.mensaje_cliente}
              </p>
            )}

            <div className="flex flex-col gap-2">
              {items.map((it) => (
                <div key={it.id} className="flex items-start justify-between text-sm gap-4 py-2 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium text-foreground">{it.descripcion}</p>
                    <p className="text-xs text-muted-foreground">
                      {it.cantidad} × {formatCLP(it.precio_unitario)}
                    </p>
                  </div>
                  <p className="font-medium text-foreground whitespace-nowrap">
                    {formatCLP(it.cantidad * it.precio_unitario)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="font-semibold text-foreground">Total</span>
              <span className="text-2xl font-bold text-primary">{formatCLP(propuesta.monto_total)}</span>
            </div>

            <a
              href={`/api/pdf/propuesta/token/${token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <Download className="h-4 w-4" />
              Descargar PDF
            </a>

            <p className="text-xs text-muted-foreground text-center">
              Cotización enviada el {propuesta.enviada_en ? formatDate(propuesta.enviada_en) : "—"} ·
              válida por {VIGENCIA_DIAS} días.
            </p>
          </CardContent>
        </Card>

        {yaDecidida ? (
          <Card>
            <CardContent className="py-6 text-center">
              <p className="text-foreground font-medium">
                {propuesta.estado === "aprobada"
                  ? "Ya aprobaste esta cotización. Nuestro equipo se pondrá en contacto contigo pronto."
                  : "Ya rechazaste esta cotización. Si cambiaste de opinión, escríbenos directamente."}
              </p>
            </CardContent>
          </Card>
        ) : vencida ? (
          <Card>
            <CardContent className="py-6 text-center">
              <p className="text-foreground font-medium">
                Esta cotización ya venció. Contáctanos para recibir una versión actualizada.
              </p>
            </CardContent>
          </Card>
        ) : (
          <PropuestaDecisionButtons token={token} />
        )}
      </div>
    </div>
  );
}
