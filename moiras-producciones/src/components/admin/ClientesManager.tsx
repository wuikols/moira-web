"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { sileo } from "sileo";
import { Users2, Search, ArrowLeft, Plus, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isValidRutCL, isValidEmail, isValidTelefonoCL, formatCelularCL, formatRutMientrasEscribe, formatDate, formatFolio, cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { Cliente, CotizacionEstado } from "@/types";
import SelectorUbicacionChile from "./SelectorUbicacionChile";
import EliminarForzadoDialog from "./EliminarForzadoDialog";

const ESTADO_LABELS: Record<CotizacionEstado, string> = {
  nueva: "Nueva",
  en_revision: "En revisión",
  cotizacion_enviada: "Cotización enviada",
  ganada: "Ganada",
  perdida: "Perdida",
};

interface SolicitudResumen {
  id: string;
  folio: number;
  tipo_evento: string;
  fecha_evento: string;
  estado: CotizacionEstado;
}

const CLIENTE_VACIO = {
  nombre: "",
  razon_social: "",
  rut: "",
  giro: "",
  direccion: "",
  comuna: "",
  telefono: "",
  email: "",
};

export default function ClientesManager({ clientes, esAdmin }: { clientes: Cliente[]; esAdmin: boolean }) {
  const router = useRouter();
  const [seleccionado, setSeleccionado] = useState<Cliente | "nuevo" | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [form, setForm] = useState(CLIENTE_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [solicitudes, setSolicitudes] = useState<SolicitudResumen[] | null>(null);

  // Llegando desde "Ver ficha del cliente" en una Solicitud (?cliente=<id>) —
  // selecciona ese cliente automáticamente al cargar la página.
  useEffect(() => {
    const clienteId = new URLSearchParams(window.location.search).get("cliente");
    if (!clienteId) return;
    const encontrado = clientes.find((c) => c.id === clienteId);
    if (encontrado) abrirDetalle(encontrado);
  }, [clientes]);

  // Solicitudes de este cliente, para ir y venir entre su ficha y cada una —
  // se consulta al vuelo (no viene precargado desde el server para no traer
  // todas las solicitudes de todos los clientes de una).
  useEffect(() => {
    if (!seleccionado || seleccionado === "nuevo") {
      setSolicitudes(null);
      return;
    }
    let cancelado = false;
    const supabase = createClient();
    supabase
      .from("cotizaciones")
      .select("id, folio, tipo_evento, fecha_evento, estado")
      .eq("cliente_id", seleccionado.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!cancelado) setSolicitudes((data ?? []) as SolicitudResumen[]);
      });
    return () => {
      cancelado = true;
    };
  }, [seleccionado]);

  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return clientes;
    return clientes.filter((c) =>
      `${c.razon_social ?? ""} ${c.nombre ?? ""} ${c.rut ?? ""} ${c.email ?? ""} ${c.telefono ?? ""}`
        .toLowerCase()
        .includes(texto)
    );
  }, [clientes, busqueda]);

  function abrirNuevo() {
    setForm(CLIENTE_VACIO);
    setSeleccionado("nuevo");
  }

  function abrirDetalle(c: Cliente) {
    setForm({
      nombre: c.nombre ?? "",
      razon_social: c.razon_social ?? "",
      rut: c.rut ?? "",
      giro: c.giro ?? "",
      direccion: c.direccion ?? "",
      comuna: c.comuna ?? "",
      telefono: c.telefono ?? "",
      email: c.email ?? "",
    });
    setSeleccionado(c);
  }

  async function guardar() {
    if (form.rut.trim() && !isValidRutCL(form.rut)) {
      sileo.error({ title: "El RUT ingresado no es válido" });
      return;
    }
    if (form.email.trim() && !isValidEmail(form.email)) {
      sileo.error({ title: "El email ingresado no es válido" });
      return;
    }
    if (form.telefono.trim() && !isValidTelefonoCL(form.telefono)) {
      sileo.error({ title: "El teléfono ingresado no es válido" });
      return;
    }
    if (!form.nombre.trim() && !form.razon_social.trim()) {
      sileo.error({ title: "Ingresa un nombre o razón social" });
      return;
    }

    setGuardando(true);
    try {
      const esNuevo = seleccionado === "nuevo";
      const url = esNuevo ? "/api/admin/clientes" : `/api/admin/clientes/${(seleccionado as Cliente).id}`;
      const res = await fetch(url, {
        method: esNuevo ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo guardar" });
        return;
      }
      sileo.success({ title: esNuevo ? "Cliente creado" : "Cliente actualizado" });
      setSeleccionado(null);
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar, intenta nuevamente" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
        <Button onClick={abrirNuevo} className="gap-2">
          <Plus className="h-3.5 w-3.5" />
          Nuevo cliente
        </Button>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden flex h-[calc(100vh-12rem)] min-h-[420px]">
        {/* Lista — se oculta en móvil cuando hay un cliente seleccionado */}
        <div
          className={cn(
            "w-full md:w-80 shrink-0 border-r border-border flex flex-col",
            seleccionado && "hidden md:flex"
          )}
        >
          <div className="p-3 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Buscar cliente..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {clientesFiltrados.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted-foreground px-4">
                <Users2 className="h-8 w-8" />
                <p>{clientes.length === 0 ? "Aún no hay clientes registrados." : "Sin resultados."}</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {clientesFiltrados.map((c) => {
                  const activo = seleccionado !== "nuevo" && seleccionado?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => abrirDetalle(c)}
                      className={cn(
                        "w-full text-left px-4 py-3 transition-colors",
                        activo ? "bg-primary/10" : "hover:bg-muted/50"
                      )}
                    >
                      <p className="font-medium text-foreground truncate">
                        {c.razon_social || c.nombre || "—"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {c.email || c.telefono || "Sin contacto"}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Detalle — ocupa toda la pantalla en móvil cuando hay selección */}
        <div className={cn("flex-1 min-w-0 flex flex-col", !seleccionado && "hidden md:flex")}>
          {!seleccionado ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              Selecciona un cliente para ver su detalle.
            </div>
          ) : (
            <>
              <div className="p-4 border-b border-border flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  onClick={() => setSeleccionado(null)}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h2 className="font-semibold text-foreground">
                    {seleccionado === "nuevo" ? "Nuevo cliente" : "Editar cliente"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Datos usados en las Cotizaciones y Contratos de este cliente.
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-nombre">Nombre</Label>
                    <Input
                      id="cl-nombre"
                      value={form.nombre}
                      onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value.toUpperCase() }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-razon">Razón Social (si es empresa)</Label>
                    <Input
                      id="cl-razon"
                      value={form.razon_social}
                      onChange={(e) => setForm((p) => ({ ...p, razon_social: e.target.value.toUpperCase() }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-rut">RUT</Label>
                    <Input
                      id="cl-rut"
                      placeholder="12.345.678-9"
                      value={form.rut}
                      onChange={(e) => setForm((p) => ({ ...p, rut: formatRutMientrasEscribe(e.target.value) }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-giro">Giro</Label>
                    <Input
                      id="cl-giro"
                      value={form.giro}
                      onChange={(e) => setForm((p) => ({ ...p, giro: e.target.value.toUpperCase() }))}
                    />
                  </div>
                </div>

                <SelectorUbicacionChile
                  key={seleccionado === "nuevo" ? "nuevo" : seleccionado.id}
                  comuna={form.comuna}
                  onChange={(comuna) => setForm((p) => ({ ...p, comuna }))}
                />

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="cl-direccion">Dirección</Label>
                    <Input
                      id="cl-direccion"
                      value={form.direccion}
                      onChange={(e) => setForm((p) => ({ ...p, direccion: e.target.value.toUpperCase() }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-telefono">Teléfono</Label>
                    <Input
                      id="cl-telefono"
                      placeholder="+56 9 1234 5678"
                      value={form.telefono}
                      onChange={(e) => setForm((p) => ({ ...p, telefono: formatCelularCL(e.target.value) }))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cl-email">Email</Label>
                    <Input
                      id="cl-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </div>
                </div>

                {seleccionado !== "nuevo" && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-border">
                    <Label>Solicitudes de este cliente</Label>
                    {solicitudes === null ? (
                      <p className="text-sm text-muted-foreground">Cargando...</p>
                    ) : solicitudes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Aún no tiene solicitudes.</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {solicitudes.map((s) => (
                          <Link
                            key={s.id}
                            href={`/admin/cotizaciones/${s.id}`}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border hover:border-primary/40 hover:bg-muted/50 transition-colors text-sm"
                          >
                            <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="font-medium text-foreground">{formatFolio(s.folio)}</span>
                            <span className="text-muted-foreground capitalize">{s.tipo_evento}</span>
                            <span className="text-muted-foreground">· {formatDate(s.fecha_evento)}</span>
                            <span className="ml-auto text-xs text-muted-foreground">
                              {ESTADO_LABELS[s.estado]}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-border flex items-center justify-between gap-2">
                {esAdmin && seleccionado !== "nuevo" && (
                  <Button
                    variant="destructive"
                    type="button"
                    onClick={() => setEliminando(true)}
                  >
                    Eliminar cliente
                  </Button>
                )}
                <div className="flex gap-2 ml-auto">
                  <Button variant="ghost" onClick={() => setSeleccionado(null)}>
                    Cancelar
                  </Button>
                  <Button onClick={guardar} disabled={guardando}>
                    {guardando ? "Guardando..." : "Guardar"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {seleccionado && seleccionado !== "nuevo" && (
        <EliminarForzadoDialog
          open={eliminando}
          onOpenChange={setEliminando}
          tipo="cliente"
          nombreEntidad={seleccionado.razon_social || seleccionado.nombre || "este cliente"}
          impactoUrl={`/api/admin/clientes/${seleccionado.id}/impacto-borrado`}
          deleteUrl={`/api/admin/clientes/${seleccionado.id}`}
          buildBody={(motivo) => ({ motivo })}
          redirectTo="/admin/clientes"
          onEliminado={() => setSeleccionado(null)}
        />
      )}
    </div>
  );
}
