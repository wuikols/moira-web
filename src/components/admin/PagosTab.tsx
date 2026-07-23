"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, formatCLP } from "@/lib/utils";
import { MEDIOS_PAGO, MEDIO_PAGO_LABEL, type HitoConEstadoPago, type Pago, type MedioPago } from "@/types";

const ESTADO_ESTILOS: Record<HitoConEstadoPago["estado"], string> = {
  pendiente: "bg-muted text-muted-foreground",
  parcial: "bg-secondary/20 text-secondary",
  pagado: "bg-success/15 text-success",
};

const ESTADO_LABEL: Record<HitoConEstadoPago["estado"], string> = {
  pendiente: "Pendiente",
  parcial: "Parcial",
  pagado: "Pagado",
};

export default function PagosTab({
  contratoId,
  hitos,
  pagos,
  puedeCrear,
  puedeEliminar,
}: {
  contratoId: string;
  hitos: HitoConEstadoPago[];
  /** Vacío si quien mira no tiene permiso "pagos" read — solo se muestra el estado de los hitos. */
  pagos: Pago[];
  puedeCrear: boolean;
  puedeEliminar: boolean;
}) {
  const router = useRouter();
  const [mostrarForm, setMostrarForm] = useState(false);
  const [monto, setMonto] = useState("");
  const [fechaPago, setFechaPago] = useState(new Date().toISOString().slice(0, 10));
  const [medioPago, setMedioPago] = useState<MedioPago | "">("");
  const [referencia, setReferencia] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [accionandoId, setAccionandoId] = useState<string | null>(null);

  async function handleRegistrar() {
    if (!monto || Number(monto) <= 0) {
      sileo.error({ title: "Ingresa un monto válido" });
      return;
    }
    if (!medioPago) {
      sileo.error({ title: "Selecciona el medio de pago" });
      return;
    }
    if (!referencia.trim()) {
      sileo.error({ title: "Ingresa el número de referencia" });
      return;
    }
    if (!archivo) {
      sileo.error({ title: "Adjunta el comprobante de pago" });
      return;
    }

    setGuardando(true);
    try {
      const formData = new FormData();
      formData.set("contrato_id", contratoId);
      formData.set("monto", monto);
      formData.set("fecha_pago", fechaPago);
      formData.set("medio_pago", medioPago);
      formData.set("referencia", referencia);
      formData.set("archivo", archivo);

      const res = await fetch("/api/admin/pagos", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al registrar el pago");

      sileo.success({ title: "Pago registrado" });
      setMonto("");
      setMedioPago("");
      setReferencia("");
      setArchivo(null);
      setMostrarForm(false);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo registrar" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleVerComprobante(id: string) {
    setAccionandoId(id);
    try {
      const res = await fetch(`/api/admin/pagos/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error ?? "No se pudo generar el link");
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo abrir el comprobante" });
    } finally {
      setAccionandoId(null);
    }
  }

  async function handleEliminar(id: string) {
    if (!confirm("¿Eliminar este pago? Esto recalcula el estado de los hitos.")) return;
    setAccionandoId(id);
    try {
      const res = await fetch(`/api/admin/pagos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar");
      sileo.success({ title: "Pago eliminado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo eliminar" });
    } finally {
      setAccionandoId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card rounded-xl border border-border p-5">
        <h2 className="font-semibold text-foreground mb-4">Hitos de pago</h2>
        <div className="flex flex-col divide-y divide-border">
          {hitos.map((h) => (
            <div key={h.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="font-medium text-foreground truncate">{h.descripcion}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCLP(h.montoPagado)} de {formatCLP(h.monto)}
                  {h.saldo > 0 && ` — falta ${formatCLP(h.saldo)}`}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${ESTADO_ESTILOS[h.estado]}`}
              >
                {ESTADO_LABEL[h.estado]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {puedeCrear && (
        <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-foreground">Registrar pago</h2>
            {!mostrarForm && (
              <Button variant="outline" size="sm" onClick={() => setMostrarForm(true)} className="gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Nuevo pago
              </Button>
            )}
          </div>

          {mostrarForm && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="monto-pago">Monto</Label>
                  <Input
                    id="monto-pago"
                    type="number"
                    min={1}
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="fecha-pago">Fecha de pago</Label>
                  <Input
                    id="fecha-pago"
                    type="date"
                    value={fechaPago}
                    onChange={(e) => setFechaPago(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="medio-pago">Medio de pago</Label>
                  <Select value={medioPago} onValueChange={(v) => setMedioPago(v as MedioPago)}>
                    <SelectTrigger id="medio-pago" className="w-full">
                      <SelectValue placeholder="Selecciona un medio" />
                    </SelectTrigger>
                    <SelectContent>
                      {MEDIOS_PAGO.map((m) => (
                        <SelectItem key={m} value={m}>
                          {MEDIO_PAGO_LABEL[m]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="referencia-pago">N° de referencia</Label>
                  <Input
                    id="referencia-pago"
                    placeholder="Ej: transferencia #123456"
                    value={referencia}
                    onChange={(e) => setReferencia(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="comprobante-pago">Comprobante</Label>
                <Input
                  id="comprobante-pago"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleRegistrar} disabled={guardando} className="w-fit">
                  {guardando ? "Guardando..." : "Guardar pago"}
                </Button>
                <Button variant="ghost" onClick={() => setMostrarForm(false)} disabled={guardando}>
                  Cancelar
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {pagos.length > 0 && (
        <div className="bg-card rounded-xl border border-border p-5">
          <h2 className="font-semibold text-foreground mb-4">Historial de pagos</h2>
          <div className="flex flex-col divide-y divide-border">
            {pagos.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{formatCLP(p.monto)}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {formatDate(p.fecha_pago)} · {MEDIO_PAGO_LABEL[p.medio_pago]}
                    {p.referencia && ` · ${p.referencia}`}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={accionandoId === p.id}
                    onClick={() => handleVerComprobante(p.id)}
                    title="Ver comprobante"
                  >
                    <FileText className="h-3.5 w-3.5" />
                  </Button>
                  {puedeEliminar && (
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={accionandoId === p.id}
                      onClick={() => handleEliminar(p.id)}
                      title="Eliminar"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
