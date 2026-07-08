"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Trash2, ExternalLink } from "lucide-react";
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
import { formatDate, estadoVencimiento } from "@/lib/utils";
import type { PersonalFreelanceDocumento, PersonalDocumentoTipo } from "@/types";

const TIPO_LABELS: Record<PersonalDocumentoTipo, string> = {
  contrato_prestacion_servicios: "Contrato de prestación de servicios",
  certificado_antecedentes: "Certificado de antecedentes",
  otro: "Otro",
};

const BADGE_ESTILOS: Record<string, string> = {
  vigente: "bg-success/15 text-success",
  por_vencer: "bg-secondary/20 text-secondary",
  vencido: "bg-destructive/15 text-destructive",
  sin_fecha: "bg-muted text-muted-foreground",
};

const BADGE_LABELS: Record<string, string> = {
  vigente: "Vigente",
  por_vencer: "Vence pronto",
  vencido: "Vencido",
  sin_fecha: "Sin fecha",
};

export default function PersonalFreelanceDocumentos({
  freelancerId,
  documentos,
}: {
  freelancerId: string;
  documentos: PersonalFreelanceDocumento[];
}) {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [tipo, setTipo] = useState<PersonalDocumentoTipo>("contrato_prestacion_servicios");
  const [fechaEmision, setFechaEmision] = useState("");
  const [fechaVencimiento, setFechaVencimiento] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [accionandoId, setAccionandoId] = useState<string | null>(null);

  async function handleSubir() {
    if (!archivo) {
      sileo.error({ title: "Selecciona un archivo" });
      return;
    }

    setSubiendo(true);
    try {
      const formData = new FormData();
      formData.set("archivo", archivo);
      formData.set("tipo", tipo);
      if (fechaEmision) formData.set("fecha_emision", fechaEmision);
      if (fechaVencimiento) formData.set("fecha_vencimiento", fechaVencimiento);

      const res = await fetch(`/api/admin/personal/${freelancerId}/documentos`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al subir el documento");

      sileo.success({ title: "Documento subido" });
      setFechaEmision("");
      setFechaVencimiento("");
      setArchivo(null);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo subir" });
    } finally {
      setSubiendo(false);
    }
  }

  async function handleVer(id: string) {
    setAccionandoId(id);
    try {
      const res = await fetch(`/api/admin/personal/documentos/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error ?? "No se pudo generar el link");
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo abrir el documento" });
    } finally {
      setAccionandoId(null);
    }
  }

  async function handleEliminar(id: string) {
    setAccionandoId(id);
    try {
      const res = await fetch(`/api/admin/personal/documentos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar");
      sileo.success({ title: "Documento eliminado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo eliminar" });
    } finally {
      setAccionandoId(null);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Documentos</h2>

      {documentos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin documentos todavía.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {documentos.map((doc) => {
            const estado = estadoVencimiento(doc.fecha_vencimiento);
            return (
              <div
                key={doc.id}
                className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0"
              >
                <div>
                  <p className="font-medium text-foreground">{TIPO_LABELS[doc.tipo]}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.fecha_vencimiento
                      ? `Vence el ${formatDate(doc.fecha_vencimiento)}`
                      : "Sin fecha de vencimiento"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${BADGE_ESTILOS[estado]}`}
                  >
                    {BADGE_LABELS[estado]}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={accionandoId === doc.id}
                    onClick={() => handleVer(doc.id)}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={accionandoId === doc.id}
                    onClick={() => handleEliminar(doc.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-border pt-4 flex flex-col gap-3">
        <Label>Agregar documento</Label>
        <Select value={tipo} onValueChange={(v) => setTipo(v as PersonalDocumentoTipo)}>
          <SelectTrigger>
            <SelectValue>{() => TIPO_LABELS[tipo]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {Object.entries(TIPO_LABELS).map(([valor, label]) => (
              <SelectItem key={valor} value={valor}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha-emision" className="text-xs">
              Fecha de emisión
            </Label>
            <Input
              id="fecha-emision"
              type="date"
              value={fechaEmision}
              onChange={(e) => setFechaEmision(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fecha-vencimiento" className="text-xs">
              Fecha de vencimiento
            </Label>
            <Input
              id="fecha-vencimiento"
              type="date"
              value={fechaVencimiento}
              onChange={(e) => setFechaVencimiento(e.target.value)}
            />
          </div>
        </div>

        <Input
          key={archivo ? "con-archivo" : "sin-archivo"}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
        />

        <Button onClick={handleSubir} disabled={subiendo} variant="outline">
          {subiendo ? "Subiendo..." : "Subir documento"}
        </Button>
      </div>
    </div>
  );
}
