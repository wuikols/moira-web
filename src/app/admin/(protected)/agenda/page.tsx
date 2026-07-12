import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import AgendaManager from "@/components/admin/AgendaManager";
import { CalendarCheck, CalendarClock, CalendarX, CalendarDays } from "lucide-react";
import type { Proyecto, Cotizacion, DiaBloqueado } from "@/types";

export const metadata: Metadata = { title: "Agenda | Admin" };
export const revalidate = 0;

export default async function AgendaPage() {
  const supabase = await createClient();

  // 1. Obtener proyectos (eventos confirmados)
  const { data: proyectosData } = await supabase
    .from("proyectos")
    .select("id, nombre, tipo_evento, fecha_evento, lugar_evento, estado, productor_id, coordinador_id")
    .order("fecha_evento", { ascending: true });

  // 2. Obtener cotizaciones con fecha definida (eventos tentativos)
  const { data: cotizacionesData } = await supabase
    .from("cotizaciones")
    .select("id, nombre_cliente, tipo_evento, fecha_evento, lugar_evento, estado, num_invitados, presupuesto_estimado")
    .not("fecha_evento", "is", null)
    .in("estado", ["nueva", "en_revision", "cotizacion_enviada"])
    .order("fecha_evento", { ascending: true });

  // 3. Obtener días bloqueados
  const { data: diasBloqueadosData } = await supabase
    .from("dias_bloqueados")
    .select("*")
    .order("fecha", { ascending: true });

  // 4. Obtener configuración
  const { data: configuracionData } = await supabase
    .from("configuracion_sitio")
    .select("max_eventos_por_dia")
    .eq("id", 1)
    .single();

  const proyectos = (proyectosData ?? []) as Proyecto[];
  // Convertimos a Cotizacion básica para el calendario
  const cotizaciones = (cotizacionesData ?? []) as unknown as Cotizacion[];
  const diasBloqueados = (diasBloqueadosData ?? []) as DiaBloqueado[];
  const maxEventosPorDia = configuracionData?.max_eventos_por_dia ?? 2;

  const ahora = new Date();
  const hoy = ahora.toISOString().slice(0, 10);
  const en7DiasISO = new Date(ahora.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
  const proximos7Dias =
    proyectos.filter((p) => p.fecha_evento >= hoy && p.fecha_evento <= en7DiasISO && p.estado !== "cancelado").length +
    cotizaciones.filter((c) => c.fecha_evento >= hoy && c.fecha_evento <= en7DiasISO).length;

  const KPIS = [
    { label: "Eventos confirmados", value: proyectos.length, icon: CalendarCheck },
    { label: "Cotizaciones tentativas", value: cotizaciones.length, icon: CalendarClock },
    { label: "Días bloqueados", value: diasBloqueados.length, icon: CalendarX },
    { label: "Próximos 7 días", value: proximos7Dias, icon: CalendarDays },
  ];

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agenda de Eventos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visualiza eventos confirmados, cotizaciones tentativas y gestiona días bloqueados.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {KPIS.map((stat) => (
          <div key={stat.label} className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border">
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

      <AgendaManager
        initialProyectos={proyectos}
        initialCotizaciones={cotizaciones}
        initialDiasBloqueados={diasBloqueados}
        maxEventosPorDia={maxEventosPorDia}
      />
    </div>
  );
}
