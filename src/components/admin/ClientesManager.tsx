"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Users2 } from "lucide-react";
import DataTable, { type ColumnaDef } from "./DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { isValidRutCL, isValidEmail, isValidTelefonoCL, formatCelularCL, formatRutMientrasEscribe } from "@/lib/utils";
import type { Cliente } from "@/types";
import SelectorUbicacionChile from "./SelectorUbicacionChile";
import EliminarForzadoDialog from "./EliminarForzadoDialog";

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
  const [editando, setEditando] = useState<Cliente | "nuevo" | null>(null);
  const [form, setForm] = useState(CLIENTE_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  function abrirNuevo() {
    setForm(CLIENTE_VACIO);
    setEditando("nuevo");
  }

  function abrirEditar(c: Cliente) {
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
    setEditando(c);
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
      const esNuevo = editando === "nuevo";
      const url = esNuevo ? "/api/admin/clientes" : `/api/admin/clientes/${(editando as Cliente).id}`;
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
      setEditando(null);
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar, intenta nuevamente" });
    } finally {
      setGuardando(false);
    }
  }

  const columnas: ColumnaDef<Cliente>[] = [
    {
      clave: "nombre",
      titulo: "Cliente",
      valor: (c) => `${c.razon_social ?? ""} ${c.nombre ?? ""} ${c.rut ?? ""}`,
      ordenable: true,
      render: (c) => (
        <div>
          <span className="font-medium text-foreground">{c.razon_social || c.nombre || "—"}</span>
          {c.rut && <p className="text-xs text-muted-foreground">RUT: {c.rut}</p>}
        </div>
      ),
    },
    {
      clave: "contacto",
      titulo: "Contacto",
      valor: (c) => `${c.email ?? ""} ${c.telefono ?? ""}`,
      ocultarEnMovil: true,
      render: (c) => (
        <span className="text-muted-foreground">{c.email || c.telefono || "—"}</span>
      ),
    },
    {
      clave: "direccion",
      titulo: "Dirección",
      valor: (c) => `${c.direccion ?? ""} ${c.comuna ?? ""}`,
      ocultarEnMovil: true,
      render: (c) => (
        <span className="text-muted-foreground">
          {[c.direccion, c.comuna].filter(Boolean).join(", ") || "—"}
        </span>
      ),
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
        <Button onClick={abrirNuevo}>Nuevo cliente</Button>
      </div>

      <DataTable
        filas={clientes}
        columnas={columnas}
        onFilaClick={abrirEditar}
        vacio={
          <div className="flex flex-col items-center gap-3">
            <Users2 className="h-8 w-8" />
            <p>Aún no hay clientes registrados.</p>
          </div>
        }
      />

      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando === "nuevo" ? "Nuevo cliente" : "Editar cliente"}</DialogTitle>
            <DialogDescription>
              Datos usados en las Cotizaciones y Contratos de este cliente.
            </DialogDescription>
          </DialogHeader>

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
            key={editando === "nuevo" ? "nuevo" : editando?.id}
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

          <DialogFooter className="sm:justify-between">
            {esAdmin && editando !== "nuevo" && editando && (
              <Button
                variant="destructive"
                type="button"
                onClick={() => setEliminando(true)}
                className="sm:mr-auto"
              >
                Eliminar cliente
              </Button>
            )}
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setEditando(null)}>
                Cancelar
              </Button>
              <Button onClick={guardar} disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {editando && editando !== "nuevo" && (
        <EliminarForzadoDialog
          open={eliminando}
          onOpenChange={setEliminando}
          tipo="cliente"
          nombreEntidad={editando.razon_social || editando.nombre || "este cliente"}
          impactoUrl={`/api/admin/clientes/${editando.id}/impacto-borrado`}
          deleteUrl={`/api/admin/clientes/${editando.id}`}
          buildBody={(motivo) => ({ motivo })}
          redirectTo="/admin/clientes"
          onEliminado={() => setEditando(null)}
        />
      )}
    </div>
  );
}
