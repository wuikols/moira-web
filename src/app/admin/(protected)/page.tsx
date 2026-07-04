import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { FileText, TrendingUp, CircleCheck, MessageCircle, ArrowRight, Users, Target } from "lucide-react";
import type { Cotizacion, CotizacionEstado } from "@/types";
import VisitantesEnVivo from "@/components/admin/VisitantesEnVivo";

export const metadata = { title: "Dashboard | Admin" };
export const revalidate = 0;

const ESTADO_LABELS: Record<CotizacionEstado, string> = {
  nueva: "Nueva",
  en_revision: "En revisión",
  cotizacion_enviada: "Cotización enviada",
  ganada: "Ganada",
  perdida: "Perdida",
};

export default async function AdminDashboardPage() {
  let cotizaciones: Cotizacion[] = [];
  let visitantesHoy = 0;
  let leadsHoy = 0;

  const inicioHoy = new Date();
  inicioHoy.setHours(0, 0, 0, 0);

  try {
    const supabase = await createClient();
    const [{ data }, { data: visitasHoy }, { count: cotizacionesHoy }, { count: mensajesHoy }] =
      await Promise.all([
        supabase.from("cotizaciones").select("*").order("created_at", { ascending: false }),
        supabase
          .from("visitas")
          .select("session_id")
          .gte("created_at", inicioHoy.toISOString()),
        supabase
          .from("cotizaciones")
          .select("id", { count: "exact", head: true })
          .gte("created_at", inicioHoy.toISOString()),
        supabase
          .from("mensajes_contacto")
          .select("id", { count: "exact", head: true })
          .gte("created_at", inicioHoy.toISOString()),
      ]);

    cotizaciones = (data ?? []) as Cotizacion[];
    visitantesHoy = new Set((visitasHoy ?? []).map((v) => v.session_id)).size;
    leadsHoy = (cotizacionesHoy ?? 0) + (mensajesHoy ?? 0);
  } catch {
    // Supabase no configurado aún
  }

  const total = cotizaciones.length;
  const nuevas = cotizaciones.filter((c) => c.estado === "nueva").length;
  const ganadas = cotizaciones.filter((c) => c.estado === "ganada").length;
  const recientes = cotizaciones.slice(0, 5);

  const tasaConversion =
    visitantesHoy > 0 ? Math.round((leadsHoy / visitantesHoy) * 100) : null;

  const STATS = [
    { label: "Cotizaciones totales", value: total, icon: FileText },
    { label: "Nuevas por revisar", value: nuevas, icon: TrendingUp },
    { label: "Ganadas", value: ganadas, icon: CircleCheck },
  ];

  const STATS_VISITAS = [
    { label: "Visitantes hoy", value: visitantesHoy, icon: Users },
    {
      label: "Conversión hoy",
      value: tasaConversion === null ? "—" : `${tasaConversion}%`,
      icon: Target,
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-foreground mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border"
          >
            <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-primary/10 shrink-0">
              <stat.icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <VisitantesEnVivo />
        {STATS_VISITAS.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border"
          >
            <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-primary/10 shrink-0">
              <stat.icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground leading-none">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Últimas cotizaciones */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Últimas solicitudes</h2>
            <Link
              href="/admin/cotizaciones"
              className="flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Ver todas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recientes.length === 0 ? (
            <div className="py-14 text-center text-muted-foreground text-sm">
              Aún no hay cotizaciones. Aparecerán aquí cuando clientes completen el formulario.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recientes.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/admin/cotizaciones/${c.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {c.nombre_cliente}
                        {c.nombre_pareja && ` & ${c.nombre_pareja}`}
                      </p>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {c.tipo_evento} · {formatDate(c.created_at)}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {ESTADO_LABELS[c.estado]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Agente de WhatsApp — próximamente */}
        <div className="bg-card rounded-xl border border-border p-6 flex flex-col">
          <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-success/10 mb-4">
            <MessageCircle className="h-5 w-5 text-success" />
          </div>
          <h2 className="font-semibold text-foreground mb-2">Agente de WhatsApp</h2>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">
            Aquí vivirá el asistente que responderá y calificará leads por
            WhatsApp automáticamente. Estamos preparando la integración.
          </p>
          <span className="inline-flex w-fit items-center px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
            Próximamente
          </span>
        </div>
      </div>
    </div>
  );
}
