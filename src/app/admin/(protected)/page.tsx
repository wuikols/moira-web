import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatCLP } from "@/lib/utils";
import { FileText, Users, Briefcase, CalendarClock, ArrowRight, Wallet } from "lucide-react";
import type { Cotizacion, EventoTipo, Proyecto } from "@/types";
import { ESTADO_LABEL, TIPO_EVENTO_LABEL } from "@/config/campos-solicitud";
import SaludoDashboard from "@/components/admin/dashboard/SaludoDashboard";
import VisitantesEnVivo from "@/components/admin/VisitantesEnVivo";
import GraficoIngresosPorMes, { type IngresoMes } from "@/components/admin/dashboard/GraficoIngresosPorMes";
import GraficoSolicitudesPorTipo, {
  type SolicitudPorTipo,
} from "@/components/admin/dashboard/GraficoSolicitudesPorTipo";

export const metadata = { title: "Dashboard | Admin" };
export const revalidate = 0;

const MESES_INGRESOS = 12;

function mesesRodantes(cantidad: number): string[] {
  const hoy = new Date();
  const meses: string[] = [];
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    meses.push(`${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`);
  }
  return meses;
}

export default async function AdminDashboardPage() {
  let nombreUsuario = "";
  let cotizaciones: Pick<Cotizacion, "id" | "nombre_cliente" | "nombre_pareja" | "tipo_evento" | "estado" | "created_at">[] = [];
  let proyectosProximos: Pick<Proyecto, "id" | "nombre" | "tipo_evento" | "fecha_evento" | "lugar_evento">[] = [];
  let totalClientes = 0;
  let proyectosEnProduccion = 0;
  let eventosProximos7Dias = 0;
  let ingresosPorMes: IngresoMes[] = mesesRodantes(MESES_INGRESOS).map((mes) => ({ mes, monto: 0 }));
  let puedeVerPagos = false;
  let cobradoEsteMes = 0;
  let pendienteDeCobro = 0;

  const hoy = new Date();
  const hoyISO = hoy.toISOString().slice(0, 10);
  const en7DiasISO = new Date(hoy.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
  const hace12MesesISO = new Date(hoy.getFullYear(), hoy.getMonth() - (MESES_INGRESOS - 1), 1).toISOString();
  const inicioMesISO = new Date(hoy.getFullYear(), hoy.getMonth(), 1).toISOString().slice(0, 10);

  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [
      { data: perfil },
      { data: cotizacionesData },
      { count: clientesCount },
      { count: enProduccionCount },
      { count: proximos7Count },
      { data: proximosData },
      { data: contratosData },
      { data: puedeVerPagosData },
    ] = await Promise.all([
      user
        ? supabase.from("usuarios_crm").select("nombre_completo").eq("id", user.id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("cotizaciones")
        .select("id, nombre_cliente, nombre_pareja, tipo_evento, estado, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("clientes").select("id", { count: "exact", head: true }),
      supabase.from("proyectos").select("id", { count: "exact", head: true }).eq("estado", "en_curso"),
      supabase
        .from("proyectos")
        .select("id", { count: "exact", head: true })
        .gte("fecha_evento", hoyISO)
        .lte("fecha_evento", en7DiasISO)
        .neq("estado", "cancelado"),
      supabase
        .from("proyectos")
        .select("id, nombre, tipo_evento, fecha_evento, lugar_evento")
        .gte("fecha_evento", hoyISO)
        .neq("estado", "cancelado")
        .order("fecha_evento", { ascending: true })
        .limit(5),
      supabase
        .from("contratos")
        .select("monto_total, firmado_en")
        .eq("estado", "firmado")
        .gte("firmado_en", hace12MesesISO),
      supabase.rpc("has_permission", { p_recurso: "pagos", p_accion: "read" }),
    ]);

    nombreUsuario = perfil?.nombre_completo ?? "";
    cotizaciones = cotizacionesData ?? [];
    totalClientes = clientesCount ?? 0;
    proyectosEnProduccion = enProduccionCount ?? 0;
    eventosProximos7Dias = proximos7Count ?? 0;
    proyectosProximos = proximosData ?? [];
    puedeVerPagos = !!puedeVerPagosData;

    const acumulado = new Map(ingresosPorMes.map((m) => [m.mes, 0]));
    for (const c of contratosData ?? []) {
      if (!c.firmado_en) continue;
      const mes = c.firmado_en.slice(0, 7);
      if (acumulado.has(mes)) {
        acumulado.set(mes, (acumulado.get(mes) ?? 0) + (c.monto_total ?? 0));
      }
    }
    ingresosPorMes = ingresosPorMes.map((m) => ({ mes: m.mes, monto: acumulado.get(m.mes) ?? 0 }));

    // Pagos: solo se calcula si el rol tiene el permiso — sin esto, la
    // consulta de pagos volvería vacía por RLS y el "pendiente" se vería
    // inflado con el 100% de los hitos en vez de simplemente no mostrarse.
    if (puedeVerPagos) {
      const [{ data: hitosData }, { data: pagosData }] = await Promise.all([
        supabase.from("contrato_hitos").select("monto, contrato_id, contratos!inner(estado)").eq("contratos.estado", "firmado"),
        supabase.from("pagos").select("monto, fecha_pago"),
      ]);

      const totalHitos = (hitosData ?? []).reduce((acc, h) => acc + (h.monto ?? 0), 0);
      const totalPagado = (pagosData ?? []).reduce((acc, p) => acc + (p.monto ?? 0), 0);
      pendienteDeCobro = Math.max(0, totalHitos - totalPagado);
      cobradoEsteMes = (pagosData ?? [])
        .filter((p) => p.fecha_pago >= inicioMesISO)
        .reduce((acc, p) => acc + (p.monto ?? 0), 0);
    }
  } catch {
    // Supabase no configurado aún
  }

  const totalSolicitudes = cotizaciones.length;
  const recientes = cotizaciones.slice(0, 5);

  const solicitudesPorTipo: SolicitudPorTipo[] = (Object.keys(TIPO_EVENTO_LABEL) as EventoTipo[]).map(
    (tipo) => ({
      tipo,
      cantidad: cotizaciones.filter((c) => c.tipo_evento === tipo).length,
    })
  );

  const KPIS = [
    { label: "Clientes registrados", value: totalClientes, icon: Users },
    { label: "Solicitudes totales", value: totalSolicitudes, icon: FileText },
    { label: "Proyectos en producción", value: proyectosEnProduccion, icon: Briefcase },
    { label: "Eventos próximos 7 días", value: eventosProximos7Dias, icon: CalendarClock },
  ];

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-8">
        <SaludoDashboard nombre={nombreUsuario || "de nuevo"} />
        <div className="w-full sm:w-auto">
          <VisitantesEnVivo />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        {KPIS.map((stat) => (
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-card rounded-xl border border-border p-5">
          <h2 className="font-semibold text-foreground mb-4">Ingresos por mes</h2>
          <GraficoIngresosPorMes datos={ingresosPorMes} />
        </div>
        <div className="bg-card rounded-xl border border-border p-5">
          <h2 className="font-semibold text-foreground mb-4">Solicitudes por tipo de evento</h2>
          <GraficoSolicitudesPorTipo datos={solicitudesPorTipo} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Próximos eventos */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Próximos eventos</h2>
            <Link
              href="/admin/agenda"
              className="flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Ver todos <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {proyectosProximos.length === 0 ? (
            <div className="py-14 text-center text-muted-foreground text-sm">
              No hay eventos próximos.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {proyectosProximos.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/admin/proyectos/${p.id}`}
                    className="flex items-center justify-between px-6 py-4 hover:bg-muted/50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{p.nombre}</p>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {p.lugar_evento} · {formatDate(p.fecha_evento)}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Últimas solicitudes */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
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
              Aún no hay solicitudes.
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
                        {TIPO_EVENTO_LABEL[c.tipo_evento]} · {formatDate(c.created_at)}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {ESTADO_LABEL[c.estado]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border p-6 flex flex-col">
          <div className="flex items-center justify-center w-11 h-11 rounded-lg bg-success/10 mb-4">
            <Wallet className="h-5 w-5 text-success" />
          </div>
          <h2 className="font-semibold text-foreground mb-4">Pagos</h2>
          {puedeVerPagos ? (
            <div className="flex flex-col gap-3 flex-1">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Cobrado este mes</p>
                <p className="text-xl font-bold text-success">{formatCLP(cobradoEsteMes)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Pendiente de cobro</p>
                <p className="text-xl font-bold text-foreground">{formatCLP(pendienteDeCobro)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground leading-relaxed flex-1">
              No tienes permiso para ver los pagos registrados.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
