import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import AgendaManager from "@/components/admin/AgendaManager";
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

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agenda de Eventos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visualiza eventos confirmados, cotizaciones tentativas y gestiona días bloqueados.
          </p>
        </div>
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
