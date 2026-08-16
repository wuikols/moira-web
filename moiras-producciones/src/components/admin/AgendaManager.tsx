"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Lock,
  Unlock,
  AlertTriangle,
  Plus,
  X,
  FileText,
  Briefcase,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sileo } from "sileo";
import type { Proyecto, Cotizacion, DiaBloqueado } from "@/types";

interface Props {
  initialProyectos: Proyecto[];
  initialCotizaciones: Cotizacion[];
  initialDiasBloqueados: DiaBloqueado[];
  maxEventosPorDia: number;
}

export default function AgendaManager({
  initialProyectos,
  initialCotizaciones,
  initialDiasBloqueados,
  maxEventosPorDia,
}: Props) {
  const router = useRouter();
  const [view, setView] = useState<"mes" | "semana" | "lista">("mes");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  
  // Datos locales reactivos para evitar esperar recarga en operaciones rápidas
  const [diasBloqueados, setDiasBloqueados] = useState<DiaBloqueado[]>(initialDiasBloqueados);
  const [proyectos] = useState<Proyecto[]>(initialProyectos);
  const [cotizaciones] = useState<Cotizacion[]>(initialCotizaciones);

  // Estados de modal / interacción
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<"detail" | "block">("detail");
  const [blockMotivo, setBlockMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Helper para formatear fechas a YYYY-MM-DD local
  function toLocalDateStr(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Navegación de fecha
  function prev() {
    setCurrentDate((prevDate) => {
      const nextDate = new Date(prevDate);
      if (view === "mes") {
        nextDate.setMonth(nextDate.getMonth() - 1);
      } else if (view === "semana") {
        nextDate.setDate(nextDate.getDate() - 7);
      }
      return nextDate;
    });
  }

  function next() {
    setCurrentDate((prevDate) => {
      const nextDate = new Date(prevDate);
      if (view === "mes") {
        nextDate.setMonth(nextDate.getMonth() + 1);
      } else if (view === "semana") {
        nextDate.setDate(nextDate.getDate() + 7);
      }
      return nextDate;
    });
  }

  function goToday() {
    setCurrentDate(new Date());
  }

  // Acciones en DB (Días Bloqueados)
  async function handleBloquearDia() {
    if (!selectedDateStr) return;
    setGuardando(true);
    try {
      const res = await fetch("/api/admin/agenda/dias-bloqueados", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fecha: selectedDateStr, motivo: blockMotivo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al bloquear día");

      sileo.success({ title: "Día bloqueado exitosamente" });
      
      // Actualizar estado local
      const nuevoBloqueo: DiaBloqueado = {
        id: Math.random().toString(), // temp id
        fecha: selectedDateStr,
        motivo: blockMotivo,
        created_at: new Date().toISOString(),
      };
      setDiasBloqueados((prev) => [...prev, nuevoBloqueo]);
      setBlockMotivo("");
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo bloquear el día" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleDesbloquearDia(fecha: string) {
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/agenda/dias-bloqueados?fecha=${fecha}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al desbloquear día");

      sileo.success({ title: "Día desbloqueado" });
      
      // Actualizar estado local
      setDiasBloqueados((prev) => prev.filter((d) => d.fecha !== fecha));
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo desbloquear" });
    } finally {
      setGuardando(false);
    }
  }

  // Filtrado de eventos por fecha
  function getEventosDelDia(dateStr: string) {
    const prs = proyectos.filter((p) => p.fecha_evento === dateStr);
    const cots = cotizaciones.filter((c) => c.fecha_evento === dateStr);
    const bloqueo = diasBloqueados.find((d) => d.fecha === dateStr);
    return { proyectos: prs, cotizaciones: cots, bloqueo };
  }

  // Cálculos para Vista Mensual
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Primer día del mes (1 = lunes, 0 = domingo, etc. Vamos a ajustarlo para empezar en Lunes)
  const firstDayOfMonth = new Date(year, month, 1);
  let startDayOfWeek = firstDayOfMonth.getDay(); // 0: Dom, 1: Lun ... 6: Sab
  // Ajuste para que Lunes sea el día 0, Domingo el día 6
  startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Grid de días para renderizar (42 slots de 7x6 o 35 de 7x5)
  const gridDays: { date: Date; isCurrentMonth: boolean; dateStr: string }[] = [];

  // Rellenar días del mes anterior
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, daysInPrevMonth - i);
    gridDays.push({ date: d, isCurrentMonth: false, dateStr: toLocalDateStr(d) });
  }

  // Rellenar días del mes actual
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    gridDays.push({ date: d, isCurrentMonth: true, dateStr: toLocalDateStr(d) });
  }

  // Rellenar días del mes siguiente hasta completar múltiplo de 7 (6 filas = 42 celdas)
  const totalCells = gridDays.length > 35 ? 42 : 35;
  const remainingCells = totalCells - gridDays.length;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    gridDays.push({ date: d, isCurrentMonth: false, dateStr: toLocalDateStr(d) });
  }

  // Cálculos para Vista Semanal (Lunes a Domingo alrededor de currentDate)
  const currentDayOfWeek = currentDate.getDay() === 0 ? 6 : currentDate.getDay() - 1; // Lunes = 0
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - currentDayOfWeek);

  const weekDays: { date: Date; dateStr: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    weekDays.push({ date: d, dateStr: toLocalDateStr(d) });
  }

  // Nombres de los meses y días en español
  const MESES = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const DIAS_LARGOS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  const currentMonthName = MESES[month];
  const titleText = view === "mes" 
    ? `${currentMonthName} ${year}` 
    : `Semana del ${weekDays[0].date.getDate()} de ${MESES[weekDays[0].date.getMonth()]} ${weekDays[0].date.getFullYear()}`;

  // Abrir diálogo de detalles o bloquear
  function handleCellClick(dateStr: string) {
    setSelectedDateStr(dateStr);
    const { proyectos: prs, cotizaciones: cots, bloqueo } = getEventosDelDia(dateStr);
    
    if (prs.length === 0 && cots.length === 0 && !bloqueo) {
      // Día vacío, abrir diálogo de bloqueo por defecto
      setDialogType("block");
    } else {
      setDialogType("detail");
    }
    setDialogOpen(true);
  }

  // Renderizador de colores y badges de estados
  function getEstadoBadgeClass(estado: string, tipo: "proyecto" | "cotizacion") {
    if (tipo === "proyecto") {
      switch (estado) {
        case "planificacion": return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300";
        case "en_curso": return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300";
        case "finalizado": return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300";
        case "cancelado": return "bg-gray-100 text-gray-800 border-gray-200 line-through dark:bg-gray-800 dark:text-gray-400";
        default: return "bg-gray-100 text-gray-800";
      }
    } else {
      switch (estado) {
        case "nueva": return "bg-purple-100 text-purple-800 border-purple-200 border-dashed dark:bg-purple-900/20 dark:text-purple-300";
        case "en_revision": return "bg-indigo-100 text-indigo-800 border-indigo-200 border-dashed dark:bg-indigo-900/20 dark:text-indigo-300";
        case "cotizacion_enviada": return "bg-rose-100 text-rose-800 border-rose-200 border-dashed dark:bg-rose-900/20 dark:text-rose-300";
        default: return "bg-gray-100 text-gray-800 border-dashed";
      }
    }
  }

  // Lista de eventos futuros para la vista de Lista
  const allListEvents = [
    ...proyectos.map(p => ({ ...p, type: "proyecto" as const, dateStr: p.fecha_evento })),
    ...cotizaciones.map(c => ({ ...c, type: "cotizacion" as const, dateStr: c.fecha_evento })),
    ...diasBloqueados.map(d => ({ ...d, type: "bloqueo" as const, dateStr: d.fecha })),
  ].sort((a, b) => a.dateStr.localeCompare(b.dateStr));

  return (
    <div className="flex flex-col gap-6">
      {/* Controles superiores */}
      <div className="flex flex-col sm:flex-row items-center justify-between bg-card p-4 rounded-xl border border-border gap-4">
        {/* Navegación de fechas */}
        <div className="flex items-center gap-2">
          <button
            onClick={prev}
            className="p-2 rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          
          <h2 className="text-lg font-semibold text-foreground min-w-[150px] text-center">
            {titleText}
          </h2>

          <button
            onClick={next}
            className="p-2 rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            onClick={goToday}
            className="px-3 py-2 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground ml-2 transition-colors"
          >
            Hoy
          </button>
        </div>

        {/* Leyenda rápida */}
        <div className="hidden lg:flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-blue-500" />
            <span className="text-muted-foreground font-medium">Confirmados (Proyectos)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-purple-400" />
            <span className="text-muted-foreground font-medium">Tentativos (Solicitudes)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-red-100 border border-red-300 dark:bg-red-950/20" />
            <span className="text-muted-foreground font-medium">Bloqueados / Feriados</span>
          </div>
        </div>

        {/* Selector de Vistas */}
        <div className="flex rounded-lg border border-border p-1 bg-muted">
          {(["mes", "semana", "lista"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition-all",
                view === v
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* ================= VISTA MENSUAL ================= */}
      {view === "mes" && (
        <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
          {/* Header de días de la semana */}
          <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center font-semibold text-xs text-muted-foreground py-3">
            {DIAS_CORTOS.map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          {/* Grid de días */}
          <div className="grid grid-cols-7 grid-rows-5 md:grid-rows-6 auto-rows-[100px] md:auto-rows-[120px] divide-x divide-y divide-border">
            {gridDays.map(({ date, isCurrentMonth, dateStr }) => {
              const { proyectos: prs, cotizaciones: cots, bloqueo } = getEventosDelDia(dateStr);
              const totalEvents = prs.filter(p => p.estado !== "cancelado").length + cots.length;
              const isTopeAlcanzado = totalEvents >= maxEventosPorDia;
              const isToday = toLocalDateStr(new Date()) === dateStr;

              return (
                <div
                  key={dateStr}
                  onClick={() => handleCellClick(dateStr)}
                  className={cn(
                    "p-1.5 flex flex-col justify-between hover:bg-muted/30 cursor-pointer transition-colors group relative",
                    !isCurrentMonth && "bg-muted/10 text-muted-foreground/50",
                    bloqueo && "bg-red-50/40 dark:bg-red-950/5",
                    isToday && "bg-primary/5 ring-1 ring-primary/20 inset-0"
                  )}
                >
                  {/* Fila superior de la celda: día + alertas */}
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "text-xs font-semibold flex items-center justify-center h-6 w-6 rounded-full",
                        isToday && "bg-primary text-primary-foreground",
                        isCurrentMonth && !isToday && "text-foreground",
                        !isCurrentMonth && "text-muted-foreground/60"
                      )}
                    >
                      {date.getDate()}
                    </span>

                    {/* Indicadores rápidos */}
                    <div className="flex items-center gap-1">
                      {bloqueo && (
                        <span title={`Bloqueado: ${bloqueo.motivo || "Sin motivo"}`}>
                          <Lock className="h-3 w-3 text-red-500 dark:text-red-400 shrink-0" />
                        </span>
                      )}
                      {isTopeAlcanzado && (
                        <span title="Tope de eventos alcanzado">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Cuerpo de la celda: Eventos (máximo 2/3 visibles en desktop, resto +X) */}
                  <div className="flex-1 mt-1 flex flex-col gap-1 overflow-hidden">
                    {/* Bloqueo */}
                    {bloqueo && (
                      <div className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-semibold truncate border border-red-200 dark:bg-red-950/20 dark:text-red-300 dark:border-red-900/50">
                        {bloqueo.motivo || "Bloqueado"}
                      </div>
                    )}

                    {/* Proyectos */}
                    {prs.slice(0, 2).map((p) => (
                      <div
                        key={p.id}
                        className={cn(
                          "text-[10px] px-1.5 py-0.5 rounded font-semibold truncate border text-left",
                          p.estado === "cancelado"
                            ? "bg-gray-100 text-gray-500 line-through border-gray-200 dark:bg-gray-800 dark:text-gray-400"
                            : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/20 dark:text-blue-300 dark:border-blue-900/50"
                        )}
                      >
                        {p.nombre}
                      </div>
                    ))}

                    {/* Cotizaciones */}
                    {cots.slice(0, 1).map((c) => (
                      <div
                        key={c.id}
                        className="text-[10px] px-1.5 py-0.5 rounded font-semibold truncate border border-dashed bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/10 dark:text-purple-300 dark:border-purple-900/50 text-left"
                      >
                        [Tent.] {c.nombre_cliente}
                      </div>
                    ))}

                    {/* Mostrar "+ X más" */}
                    {prs.length + cots.length > 3 && (
                      <div className="text-[9px] text-muted-foreground font-semibold px-1">
                        + {prs.length + cots.length - 3} más...
                      </div>
                    )}
                  </div>

                  {/* Botón flotante para agregar bloqueo / rápido */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDateStr(dateStr);
                      setDialogType("block");
                      setDialogOpen(true);
                    }}
                    className="absolute bottom-1 right-1 p-0.5 rounded bg-primary/10 text-primary opacity-0 group-hover:opacity-100 hover:bg-primary hover:text-primary-foreground transition-all duration-200"
                    title="Bloquear este día"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= VISTA SEMANAL ================= */}
      {view === "semana" && (
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden grid grid-cols-7 divide-x divide-border">
          {weekDays.map(({ date, dateStr }) => {
            const { proyectos: prs, cotizaciones: cots, bloqueo } = getEventosDelDia(dateStr);
            const totalEvents = prs.filter(p => p.estado !== "cancelado").length + cots.length;
            const isTopeAlcanzado = totalEvents >= maxEventosPorDia;
            const isToday = toLocalDateStr(new Date()) === dateStr;

            return (
              <div
                key={dateStr}
                className={cn(
                  "min-h-[400px] flex flex-col p-4 gap-3 bg-card hover:bg-muted/10 transition-colors relative",
                  bloqueo && "bg-red-50/20 dark:bg-red-950/5",
                  isToday && "bg-primary/5 ring-1 ring-primary/20"
                )}
              >
                {/* Header del día de la semana */}
                <div className="border-b border-border pb-3 flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground font-medium">
                    {DIAS_LARGOS[date.getDay() === 0 ? 6 : date.getDay() - 1]}
                  </span>
                  <span className="text-xl font-bold text-foreground">
                    {date.getDate()}
                  </span>
                  {bloqueo && (
                    <span className="text-[10px] text-red-600 font-semibold flex items-center gap-1 mt-1 bg-red-100 px-2 py-0.5 rounded border border-red-200 dark:bg-red-950/20 dark:text-red-300 dark:border-red-900/50">
                      <Lock className="h-3 w-3 shrink-0" />
                      Bloqueado
                    </span>
                  )}
                  {isTopeAlcanzado && (
                    <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-1 mt-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 dark:bg-amber-950/20 dark:text-amber-300 dark:border-amber-900/50">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      Límite superado
                    </span>
                  )}
                </div>

                {/* Eventos */}
                <div className="flex-1 flex flex-col gap-2 overflow-y-auto">
                  {bloqueo && (
                    <div className="p-2.5 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/10 dark:border-red-900/30">
                      <h4 className="text-xs font-bold text-red-800 dark:text-red-400">Día Bloqueado</h4>
                      <p className="text-[11px] text-red-600 dark:text-red-300/80 mt-1 italic">{bloqueo.motivo || "Sin descripción"}</p>
                    </div>
                  )}

                  {/* Proyectos */}
                  {prs.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => router.push(`/admin/proyectos/${p.id}`)}
                      className={cn(
                        "p-2.5 rounded-lg border cursor-pointer hover:shadow-sm transition-all text-left",
                        p.estado === "cancelado"
                          ? "bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:border-gray-700"
                          : "bg-blue-50/80 border-blue-200 hover:border-blue-400 dark:bg-blue-950/10 dark:border-blue-900/30"
                      )}
                    >
                      <span className="text-[10px] font-semibold text-blue-500 flex items-center gap-1 mb-1">
                        <Briefcase className="h-3 w-3 shrink-0" />
                        Proyecto {p.estado}
                      </span>
                      <h4 className={cn("text-xs font-bold text-foreground", p.estado === "cancelado" && "line-through")}>
                        {p.nombre}
                      </h4>
                      <p className="text-[10px] text-muted-foreground mt-1 truncate">{p.lugar_evento}</p>
                    </div>
                  ))}

                  {/* Cotizaciones */}
                  {cots.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => router.push(`/admin/cotizaciones/${c.id}`)}
                      className="p-2.5 rounded-lg border border-dashed bg-purple-50/50 border-purple-200 hover:border-purple-400 cursor-pointer hover:shadow-sm transition-all text-left dark:bg-purple-950/5 dark:border-purple-900/30"
                    >
                      <span className="text-[10px] font-semibold text-purple-500 flex items-center gap-1 mb-1">
                        <FileText className="h-3 w-3 shrink-0" />
                        Cotización ({c.estado})
                      </span>
                      <h4 className="text-xs font-bold text-foreground">
                        {c.nombre_cliente}
                      </h4>
                      <p className="text-[10px] text-muted-foreground mt-1 truncate">{c.lugar_evento}</p>
                      <p className="text-[9px] text-purple-600 dark:text-purple-400 mt-0.5">{c.num_invitados} invitados</p>
                    </div>
                  ))}

                  {prs.length === 0 && cots.length === 0 && !bloqueo && (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground py-10">
                      <CalendarIcon className="h-8 w-8 text-muted-foreground/30 mb-2" />
                      <span className="text-[11px] font-medium">Sin eventos programados</span>
                      <button
                        onClick={() => {
                          setSelectedDateStr(dateStr);
                          setDialogType("block");
                          setDialogOpen(true);
                        }}
                        className="mt-3 text-[10px] font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-md hover:bg-primary hover:text-primary-foreground transition-all"
                      >
                        Bloquear día
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= VISTA DE LISTA ================= */}
      {view === "lista" && (
        <div className="bg-card rounded-xl border border-border shadow-sm p-6">
          <h3 className="font-semibold text-foreground mb-4">Cronograma Cronológico</h3>
          {allListEvents.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarIcon className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-sm">No hay eventos registrados en la agenda.</p>
            </div>
          ) : (
            <div className="relative border-l border-border pl-6 ml-4 flex flex-col gap-6">
              {allListEvents.map((evt, idx) => {
                const dateParts = evt.dateStr.split("-");
                const formattedDate = dateParts.length === 3 
                  ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}` 
                  : evt.dateStr;

                return (
                  <div key={evt.id || idx} className="relative group text-left">
                    {/* Círculo indicador en la línea de tiempo */}
                    <span className={cn(
                      "absolute -left-[31px] top-1.5 h-4 w-4 rounded-full border bg-card flex items-center justify-center",
                      evt.type === "proyecto" ? "border-blue-500" :
                      evt.type === "cotizacion" ? "border-purple-400 border-dashed" : "border-red-500"
                    )}>
                      <span className={cn(
                        "h-2 w-2 rounded-full",
                        evt.type === "proyecto" ? "bg-blue-500" :
                        evt.type === "cotizacion" ? "bg-purple-500" : "bg-red-500"
                      )} />
                    </span>

                    {/* Contenido del evento */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 p-4 rounded-xl border border-border bg-card hover:bg-muted/20 transition-all">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground">{formattedDate}</span>
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold border capitalize",
                            evt.type === "bloqueo"
                              ? "bg-gray-100 text-gray-800 border-dashed"
                              : getEstadoBadgeClass(evt.estado, evt.type)
                          )}>
                            {evt.type === "bloqueo" ? "Bloqueado" : evt.type === "proyecto" ? `Confirmado (${evt.estado})` : `Tentativo (${evt.estado})`}
                          </span>
                        </div>

                        <h4 className={cn(
                          "text-sm font-bold text-foreground mt-1",
                          evt.type === "proyecto" && evt.estado === "cancelado" && "line-through text-muted-foreground"
                        )}>
                          {evt.type === "bloqueo" ? `Día Bloqueado: ${evt.motivo || "Sin motivo"}` : 
                           evt.type === "proyecto" ? evt.nombre : `Cotización: ${evt.nombre_cliente}`}
                        </h4>

                        {evt.type !== "bloqueo" && (
                          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                            <span>Tipo: <strong className="capitalize">{evt.tipo_evento}</strong></span>
                            <span>•</span>
                            <span>Lugar: <strong>{evt.lugar_evento || "No especificado"}</strong></span>
                            {evt.type === "cotizacion" && evt.num_invitados && (
                              <>
                                <span>•</span>
                                <span>Invitados: <strong>{evt.num_invitados}</strong></span>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-2 md:mt-0">
                        {evt.type === "proyecto" && (
                          <button
                            onClick={() => router.push(`/admin/proyectos/${evt.id}`)}
                            className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                          >
                            Ver Proyecto
                          </button>
                        )}
                        {evt.type === "cotizacion" && (
                          <button
                            onClick={() => router.push(`/admin/cotizaciones/${evt.id}`)}
                            className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                          >
                            Ver Cotización
                          </button>
                        )}
                        {evt.type === "bloqueo" && (
                          <button
                            onClick={() => handleCellClick(evt.dateStr)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition-all flex items-center gap-1.5"
                          >
                            <Unlock className="h-3 w-3" />
                            Gestionar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= DIALOGO / MODAL DE GESTIÓN ================= */}
      {dialogOpen && selectedDateStr && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-xl flex flex-col gap-4 relative text-left">
            <button
              onClick={() => setDialogOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header del diálogo */}
            <div>
              <h3 className="text-lg font-bold text-foreground">
                {selectedDateStr.split("-").reverse().join("/")}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Gestión de eventos y disponibilidad para esta fecha.
              </p>
            </div>

            {/* Alternar tipos de diálogo si el día tiene eventos */}
            {dialogType === "detail" && (
              <div className="flex flex-col gap-4">
                {/* Mostrar información detallada de los eventos del día */}
                <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto">
                  {(() => {
                    const { proyectos: prs, cotizaciones: cots, bloqueo } = getEventosDelDia(selectedDateStr);
                    return (
                      <>
                        {bloqueo && (
                          <div className="p-4 rounded-xl border border-red-200 bg-red-50/50 dark:bg-red-950/10 flex justify-between items-start">
                            <div>
                              <h4 className="text-sm font-bold text-red-800 dark:text-red-400 flex items-center gap-1.5">
                                <Lock className="h-4 w-4" />
                                Día Bloqueado
                              </h4>
                              <p className="text-xs text-red-700 dark:text-red-300 mt-1.5 italic">
                                Motivo: {bloqueo.motivo || "Sin especificar"}
                              </p>
                            </div>
                            <button
                              onClick={() => handleDesbloquearDia(selectedDateStr)}
                              disabled={guardando}
                              className="text-xs font-semibold text-red-600 hover:text-red-800 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 shrink-0"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                              Desbloquear
                            </button>
                          </div>
                        )}

                        {prs.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => {
                              setDialogOpen(false);
                              router.push(`/admin/proyectos/${p.id}`);
                            }}
                            className="p-4 rounded-xl border border-blue-200 bg-blue-50/30 hover:border-blue-400 hover:bg-blue-50/50 cursor-pointer transition-all flex items-start gap-3"
                          >
                            <span className="p-2 rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 shrink-0">
                              <Briefcase className="h-5 w-5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-foreground truncate">{p.nombre}</h4>
                                <span className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-bold border",
                                  getEstadoBadgeClass(p.estado, "proyecto")
                                )}>
                                  Proyecto {p.estado}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 truncate">Lugar: {p.lugar_evento}</p>
                              <span className="text-[10px] text-blue-600 font-semibold block mt-1.5">Click para ir al proyecto →</span>
                            </div>
                          </div>
                        ))}

                        {cots.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              setDialogOpen(false);
                              router.push(`/admin/cotizaciones/${c.id}`);
                            }}
                            className="p-4 rounded-xl border border-purple-200 bg-purple-50/30 hover:border-purple-400 hover:bg-purple-50/50 cursor-pointer transition-all flex items-start gap-3"
                          >
                            <span className="p-2 rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 shrink-0">
                              <FileText className="h-5 w-5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-foreground truncate">{c.nombre_cliente}</h4>
                                <span className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-bold border border-dashed",
                                  getEstadoBadgeClass(c.estado, "cotizacion")
                                )}>
                                  Cotización {c.estado}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 truncate">Lugar: {c.lugar_evento || "No definido"}</p>
                              <div className="text-[10px] text-muted-foreground mt-1 flex gap-2">
                                <span>Invitados: <strong>{c.num_invitados}</strong></span>
                                <span>•</span>
                                <span>Presupuesto: <strong>{c.presupuesto_estimado || "No indicado"}</strong></span>
                              </div>
                              <span className="text-[10px] text-purple-600 font-semibold block mt-1.5">Click para ir a la cotización →</span>
                            </div>
                          </div>
                        ))}
                      </>
                    );
                  })()}
                </div>

                <div className="border-t border-border pt-4 flex gap-2 justify-between">
                  {/* Si el día no está bloqueado, dar opción a bloquearlo */}
                  {!getEventosDelDia(selectedDateStr).bloqueo && (
                    <button
                      onClick={() => setDialogType("block")}
                      className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all flex items-center gap-1.5"
                    >
                      <Lock className="h-4 w-4 text-red-500" />
                      Bloquear Día
                    </button>
                  )}
                  <button
                    onClick={() => setDialogOpen(false)}
                    className="px-4 py-2 rounded-xl bg-muted text-xs font-semibold text-foreground hover:bg-muted/80 ml-auto transition-all"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            )}

            {dialogType === "block" && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label htmlFor="block-motivo" className="text-xs font-semibold text-muted-foreground">
                    Motivo del Bloqueo (Vacaciones, Feriado, Mantenimiento, etc.)
                  </label>
                  <input
                    id="block-motivo"
                    type="text"
                    value={blockMotivo}
                    onChange={(e) => setBlockMotivo(e.target.value)}
                    placeholder="Ej. Feriado Nacional / Bodas Reservadas"
                    className="w-full px-4 py-2.5 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    maxLength={100}
                    autoFocus
                  />
                  {getEventosDelDia(selectedDateStr).proyectos.length > 0 && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3 text-amber-800 dark:bg-amber-950/20 dark:border-amber-900/30 mt-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <p className="text-[11px]">
                        <strong>Cuidado:</strong> Hay proyectos activos agendados en esta fecha. Bloquear este día servirá como alerta de disponibilidad, pero no cancelará los proyectos existentes.
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-border pt-4 flex gap-2 justify-end">
                  {getEventosDelDia(selectedDateStr).proyectos.length + getEventosDelDia(selectedDateStr).cotizaciones.length > 0 && (
                    <button
                      onClick={() => setDialogType("detail")}
                      className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all mr-auto"
                    >
                      Ver Eventos
                    </button>
                  )}
                  <button
                    onClick={() => setDialogOpen(false)}
                    className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleBloquearDia}
                    disabled={guardando}
                    className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/95 transition-all flex items-center gap-1.5"
                  >
                    {guardando ? "Guardando..." : "Bloquear disponibilidad"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
