"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export type ImpactoBorradoTipo = "cliente" | "cotizacion" | "contrato";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tipo: ImpactoBorradoTipo;
  nombreEntidad: string;
  impactoUrl: string;
  deleteUrl: string;
  /** Cuerpo del DELETE: cliente/contrato usan {motivo}, cotización usa {forzar:true, motivo_forzado}. */
  buildBody: (motivo: string) => Record<string, unknown>;
  /** A dónde navegar después de borrar (ej. "/admin/clientes"). Si se omite, solo router.refresh(). */
  redirectTo?: string;
  /**
   * Se llama justo después de un borrado exitoso, antes de la navegación —
   * para que quien abrió este diálogo desde otro modal (ej. "Editar cliente")
   * cierre ese modal padre también. Si redirectTo apunta a la misma ruta ya
   * visible, Next no vuelve a montar la página, así que sin esto el modal
   * padre se queda abierto mostrando una entidad que ya no existe.
   */
  onEliminado?: () => void;
}

interface Impacto {
  contratos?: number;
  contratosFirmados?: number;
  propuestas?: number;
  proyectos?: number;
  fichasTecnicas?: number;
  cotizaciones?: number;
  firmas?: number;
  firmado?: boolean;
}

const TEXTO_CONFIRMACION = "ELIMINAR";

export default function EliminarForzadoDialog({
  open,
  onOpenChange,
  tipo,
  nombreEntidad,
  impactoUrl,
  deleteUrl,
  buildBody,
  redirectTo,
  onEliminado,
}: Props) {
  const router = useRouter();
  const [impacto, setImpacto] = useState<Impacto | null>(null);
  const [cargandoImpacto, setCargandoImpacto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [eliminando, setEliminando] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCargandoImpacto(true);
    fetch(impactoUrl)
      .then((res) => res.json())
      .then((data) => setImpacto(data.data ?? null))
      .catch(() => setImpacto(null))
      .finally(() => setCargandoImpacto(false));
  }, [open, impactoUrl]);

  function handleOpenChange(nuevoOpen: boolean) {
    if (!nuevoOpen) {
      setImpacto(null);
      setMotivo("");
      setConfirmacion("");
    }
    onOpenChange(nuevoOpen);
  }

  const hayContratoFirmado =
    impacto?.firmado === true || (impacto?.contratosFirmados ?? 0) > 0;

  const puedeConfirmar =
    !cargandoImpacto && motivo.trim().length > 0 && confirmacion === TEXTO_CONFIRMACION;

  async function eliminar() {
    if (!puedeConfirmar) return;
    setEliminando(true);
    try {
      const res = await fetch(deleteUrl, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBody(motivo.trim())),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo eliminar" });
        return;
      }
      sileo.success({ title: "Eliminado" });
      handleOpenChange(false);
      onEliminado?.();
      if (redirectTo) {
        router.push(redirectTo);
      } else {
        router.refresh();
      }
    } catch {
      sileo.error({ title: "No se pudo eliminar, intenta nuevamente" });
    } finally {
      setEliminando(false);
    }
  }

  const items: string[] = [];
  if (tipo === "cliente") {
    items.push(`${impacto?.cotizaciones ?? 0} Solicitud(es)/Cotización(es)`);
    items.push(`${impacto?.contratos ?? 0} Contrato(s)`);
    items.push(`${impacto?.proyectos ?? 0} Proyecto(s)`);
    items.push(`${impacto?.fichasTecnicas ?? 0} Ficha(s) Técnica(s) del Evento`);
  } else if (tipo === "cotizacion") {
    items.push(`${impacto?.propuestas ?? 0} Cotización(es) enviada(s)`);
    items.push(`${impacto?.contratos ?? 0} Contrato(s)`);
    items.push(`${impacto?.proyectos ?? 0} Proyecto(s)`);
    items.push(`${impacto?.fichasTecnicas ?? 0} Ficha(s) Técnica(s) del Evento`);
  } else {
    items.push(`${impacto?.firmas ?? 0} Firma(s) electrónica(s)`);
    items.push(`${impacto?.proyectos ?? 0} Proyecto(s) (con su Bodega/Compras)`);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Eliminar {nombreEntidad}
          </DialogTitle>
          <DialogDescription>
            Esta acción es irreversible. No hay papelera ni forma de deshacerla.
          </DialogDescription>
        </DialogHeader>

        {cargandoImpacto ? (
          <p className="text-sm text-muted-foreground">Calculando qué se va a eliminar...</p>
        ) : (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 flex flex-col gap-2">
            <p className="text-sm font-medium text-destructive">Junto con esto se eliminará:</p>
            <ul className="text-sm text-muted-foreground list-disc pl-5">
              {items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
            {hayContratoFirmado && (
              <p className="text-sm font-semibold text-destructive pt-1">
                ⚠ Incluye al menos un Contrato ya FIRMADO por el cliente. Se destruye el documento
                firmado y su evidencia legal (FES/OTP) sin posibilidad de recuperarlo.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="motivo-eliminar">Motivo de la eliminación *</Label>
          <Input
            id="motivo-eliminar"
            placeholder="Ej. duplicado, dato de prueba, solicitud del cliente..."
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="confirmar-eliminar">
            Escribe <span className="font-mono font-semibold">{TEXTO_CONFIRMACION}</span> para confirmar
          </Label>
          <Input
            id="confirmar-eliminar"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value.toUpperCase())}
            autoComplete="off"
          />
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            Cancelar
          </Button>
          <Button variant="destructive" onClick={eliminar} disabled={!puedeConfirmar || eliminando}>
            {eliminando ? "Eliminando..." : "Eliminar definitivamente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
