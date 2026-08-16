"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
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
import type { BodegaMovimiento, BodegaMovimientoTipo } from "@/types";

const TIPOS: { valor: BodegaMovimientoTipo; label: string }[] = [
  { valor: "entrada", label: "Entrada (compra, reposición)" },
  { valor: "salida", label: "Salida (retiro permanente)" },
  { valor: "ajuste", label: "Ajuste (corregir el conteo)" },
  { valor: "dano", label: "Daño" },
  { valor: "perdida", label: "Pérdida" },
];

const TIPO_LABEL: Record<BodegaMovimientoTipo, string> = {
  entrada: "Entrada",
  salida: "Salida",
  ajuste: "Ajuste",
  dano: "Daño",
  perdida: "Pérdida",
};

const TIPO_ESTILO: Record<BodegaMovimientoTipo, string> = {
  entrada: "bg-success/15 text-success",
  salida: "bg-muted text-muted-foreground",
  ajuste: "bg-secondary/20 text-secondary",
  dano: "bg-destructive/15 text-destructive",
  perdida: "bg-destructive/15 text-destructive",
};

export default function BodegaMovimientos({
  itemId,
  stockActual,
  movimientos,
}: {
  itemId: string;
  stockActual: number;
  movimientos: BodegaMovimiento[];
}) {
  const router = useRouter();
  const [tipo, setTipo] = useState<BodegaMovimientoTipo>("entrada");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function handleRegistrar() {
    const numero = Number(cantidad);
    if (!Number.isInteger(numero) || (tipo === "ajuste" ? numero < 0 : numero <= 0)) {
      sileo.error({
        title: tipo === "ajuste" ? "Ingresa el nuevo total (0 o mayor)" : "Ingresa una cantidad mayor a 0",
      });
      return;
    }

    setGuardando(true);
    try {
      const body =
        tipo === "ajuste"
          ? { tipo, nuevo_stock_total: numero, motivo: motivo || undefined }
          : { tipo, cantidad: numero, motivo: motivo || undefined };

      const res = await fetch(`/api/admin/bodega/${itemId}/movimientos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo registrar el movimiento");

      sileo.success({ title: "Movimiento registrado" });
      setCantidad("");
      setMotivo("");
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo registrar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-5">
      <div>
        <h2 className="font-semibold text-foreground mb-3">Registrar movimiento</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Tipo</Label>
            <Select value={tipo} onValueChange={(v) => setTipo(v as BodegaMovimientoTipo)}>
              <SelectTrigger>
                <SelectValue>{(v: BodegaMovimientoTipo) => TIPOS.find((t) => t.valor === v)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TIPOS.map((t) => (
                  <SelectItem key={t.valor} value={t.valor}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cantidad">{tipo === "ajuste" ? "Nuevo total" : "Cantidad"}</Label>
            <Input
              id="cantidad"
              type="number"
              min={0}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder={tipo === "ajuste" ? `Actual: ${stockActual}` : "0"}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="motivo">Motivo (opcional)</Label>
            <Input id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>
        </div>
        <Button onClick={handleRegistrar} disabled={guardando} className="mt-3">
          {guardando ? "Registrando..." : "Registrar"}
        </Button>
      </div>

      <div>
        <h2 className="font-semibold text-foreground mb-3">Historial</h2>
        {movimientos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin movimientos registrados todavía.</p>
        ) : (
          <div className="flex flex-col divide-y divide-border">
            {movimientos.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-sm gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${TIPO_ESTILO[m.tipo]}`}
                  >
                    {TIPO_LABEL[m.tipo]}
                  </span>
                  <div>
                    <p className="text-foreground">
                      {m.motivo || "—"}
                      {m.proyecto && (
                        <span className="text-muted-foreground"> · {m.proyecto.nombre}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(m.created_at).toLocaleString("es-CL")}
                      {m.usuario && ` · ${m.usuario.nombre_completo}`}
                    </p>
                  </div>
                </div>
                <span className={`font-semibold ${m.cantidad > 0 ? "text-success" : "text-destructive"}`}>
                  {m.cantidad > 0 ? "+" : ""}
                  {m.cantidad}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
