"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatCLP } from "@/lib/utils";

interface HitoForm {
  descripcion: string;
  monto: string;
  fecha_vencimiento: string;
}

function hitosPorDefecto(montoTotal: number): HitoForm[] {
  const anticipo = Math.round(montoTotal * 0.3);
  const intermedia = Math.round(montoTotal * 0.4);
  const saldo = montoTotal - anticipo - intermedia;
  return [
    { descripcion: "Anticipo de reserva", monto: String(anticipo), fecha_vencimiento: "" },
    { descripcion: "Cuota intermedia", monto: String(intermedia), fecha_vencimiento: "" },
    { descripcion: "Saldo final", monto: String(saldo), fecha_vencimiento: "" },
  ];
}

export default function ContratoForm({
  propuestaId,
  montoTotal,
  fichaTecnicaLista,
}: {
  propuestaId: string;
  montoTotal: number;
  fichaTecnicaLista: boolean;
}) {
  const router = useRouter();
  const [hitos, setHitos] = useState<HitoForm[]>(hitosPorDefecto(montoTotal));
  const [politicaCancelacion, setPoliticaCancelacion] = useState(
    "Cancelación con más de 90 días de anticipación a la fecha del evento: se retiene el 100% del anticipo de reserva. Cancelación entre 89 y 30 días de anticipación: se retiene el 100% del anticipo más el 50% de las cuotas intermedias ya pagadas. Cancelación con menos de 30 días de anticipación: se retiene o exige el 100% del valor total del contrato."
  );
  const [mensajeCliente, setMensajeCliente] = useState("");
  const [enviando, setEnviando] = useState(false);

  const totalHitos = hitos.reduce((acc, h) => acc + (Number(h.monto) || 0), 0);
  const descuadrado = totalHitos !== montoTotal;

  function actualizarHito(i: number, campo: keyof HitoForm, valor: string) {
    setHitos((prev) => prev.map((h, idx) => (idx === i ? { ...h, [campo]: valor } : h)));
  }

  function agregarHito() {
    setHitos((prev) => [...prev, { descripcion: "", monto: "", fecha_vencimiento: "" }]);
  }

  function quitarHito(i: number) {
    setHitos((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));
  }

  async function handleEnviar() {
    const hitosValidos = hitos.filter((h) => h.descripcion.trim() && Number(h.monto) >= 0);
    if (hitosValidos.length === 0) {
      sileo.error({ title: "Agrega al menos un hito de pago" });
      return;
    }
    if (!politicaCancelacion.trim()) {
      sileo.error({ title: "Describe la política de cancelación" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/admin/contratos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propuesta_id: propuestaId,
          hitos: hitosValidos.map((h) => ({
            descripcion: h.descripcion,
            monto: Number(h.monto) || 0,
            fecha_vencimiento: h.fecha_vencimiento || undefined,
          })),
          politica_cancelacion_cliente: politicaCancelacion,
          mensaje_cliente: mensajeCliente || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Error al generar el contrato");
      }

      sileo.success({ title: "Contrato generado y enviado al cliente" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo generar el contrato" });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Generar contrato</h2>

      <div className="flex flex-col gap-2">
        <Label>Hitos de pago</Label>
        {hitos.map((h, i) => (
          <div key={i} className="flex gap-2 items-start">
            <Input
              placeholder="Descripción del hito"
              value={h.descripcion}
              onChange={(e) => actualizarHito(i, "descripcion", e.target.value)}
              className="flex-1"
            />
            <Input
              type="number"
              placeholder="Monto"
              value={h.monto}
              onChange={(e) => actualizarHito(i, "monto", e.target.value)}
              className="w-36"
            />
            <Input
              type="date"
              value={h.fecha_vencimiento}
              onChange={(e) => actualizarHito(i, "fecha_vencimiento", e.target.value)}
              className="w-40"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => quitarHito(i)}
              disabled={hitos.length === 1}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={agregarHito} className="w-fit gap-1.5">
        <Plus className="h-3.5 w-3.5" />
        Agregar hito
      </Button>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-sm font-medium text-muted-foreground">Total de hitos</span>
        <span className={`text-xl font-bold ${descuadrado ? "text-destructive" : "text-primary"}`}>
          {formatCLP(totalHitos)}
        </span>
      </div>
      {descuadrado && (
        <p className="text-xs text-destructive -mt-2">
          El total de los hitos ({formatCLP(totalHitos)}) no coincide con el monto de la propuesta ({formatCLP(montoTotal)}).
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="politica-cancelacion">Política de cancelación</Label>
        <Textarea
          id="politica-cancelacion"
          rows={3}
          value={politicaCancelacion}
          onChange={(e) => setPoliticaCancelacion(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mensaje-cliente-contrato">Mensaje para el cliente (opcional)</Label>
        <Textarea
          id="mensaje-cliente-contrato"
          rows={2}
          placeholder="Un mensaje personalizado que verá el cliente junto al link del contrato..."
          value={mensajeCliente}
          onChange={(e) => setMensajeCliente(e.target.value)}
        />
      </div>

      {!fichaTecnicaLista && (
        <p className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          Completa la Ficha Técnica del Evento (pestaña &quot;Ficha Técnica&quot;) antes de generar el
          contrato — es el Anexo A que el cliente va a firmar.
        </p>
      )}

      <Button onClick={handleEnviar} disabled={enviando || !fichaTecnicaLista} className="w-full">
        {enviando ? "Generando..." : "Generar y enviar contrato"}
      </Button>
    </div>
  );
}
