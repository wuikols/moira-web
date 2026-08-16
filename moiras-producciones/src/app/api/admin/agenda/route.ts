import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

export async function GET() {
  // El calendario lo pueden ver quienes tienen acceso a proyectos o a leads (cotizaciones)
  const permisoProyectos = await requirePermission("proyectos", "read");
  const permisoLeads = await requirePermission("leads", "read");

  if (!permisoProyectos.ok && !permisoLeads.ok) {
    return NextResponse.json(
      { error: "No autorizado para ver la agenda" },
      { status: 403 }
    );
  }

  const admin = createAdminClient();

  // 1. Obtener proyectos (eventos confirmados)
  const { data: proyectos, error: proyectosError } = await admin
    .from("proyectos")
    .select("id, nombre, tipo_evento, fecha_evento, lugar_evento, estado, productor_id, coordinador_id")
    .order("fecha_evento", { ascending: true });

  if (proyectosError) {
    console.error("Error cargando proyectos para agenda:", proyectosError);
    return NextResponse.json({ error: "Error al cargar proyectos" }, { status: 500 });
  }

  // 2. Obtener cotizaciones con fecha definida y estado no finalizado (eventos tentativos)
  const { data: cotizaciones, error: cotizacionesError } = await admin
    .from("cotizaciones")
    .select("id, nombre_cliente, tipo_evento, fecha_evento, lugar_evento, estado, num_invitados")
    .not("fecha_evento", "is", null)
    .in("estado", ["nueva", "en_revision", "cotizacion_enviada"])
    .order("fecha_evento", { ascending: true });

  if (cotizacionesError) {
    console.error("Error cargando cotizaciones para agenda:", cotizacionesError);
    return NextResponse.json({ error: "Error al cargar cotizaciones" }, { status: 500 });
  }

  // 3. Obtener días bloqueados
  const { data: diasBloqueados, error: diasBloqueadosError } = await admin
    .from("dias_bloqueados")
    .select("*")
    .order("fecha", { ascending: true });

  if (diasBloqueadosError) {
    console.warn("Tabla dias_bloqueados no encontrada o con error:", diasBloqueadosError);
  }

  // 4. Obtener configuración (para tope de eventos)
  const { data: configuracion } = await admin
    .from("configuracion_sitio")
    .select("max_eventos_por_dia")
    .eq("id", 1)
    .single();

  return NextResponse.json({
    proyectos,
    cotizaciones,
    dias_bloqueados: diasBloqueados ?? [],
    max_eventos_por_dia: configuracion?.max_eventos_por_dia ?? 1,
  });
}
