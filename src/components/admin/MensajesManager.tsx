"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Mail, Send, Phone, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatDate } from "@/lib/utils";
import type { MensajeContacto, UsuarioCrmBasico } from "@/types";

const SIN_ASIGNAR = "sin_asignar";

export default function MensajesManager({
  mensajesIniciales,
  usuarios,
}: {
  mensajesIniciales: MensajeContacto[];
  usuarios: UsuarioCrmBasico[];
}) {
  const router = useRouter();
  const [mensajes, setMensajes] = useState(mensajesIniciales);
  const [abierto, setAbierto] = useState<string | null>(null);

  // mensajesIniciales cambia cuando router.refresh() vuelve a pedir los
  // datos al servidor (ej. al llegar una notificación en tiempo real) — sin
  // este efecto, el estado local se quedaría pegado en los datos de la
  // primera carga.
  useEffect(() => {
    setMensajes(mensajesIniciales);
  }, [mensajesIniciales]);
  const [respuesta, setRespuesta] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleAsignar(id: string, usuarioId: string) {
    const nuevoValor = usuarioId === SIN_ASIGNAR ? null : usuarioId;
    setMensajes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, asignado_a: nuevoValor ?? undefined } : m))
    );
    const res = await fetch(`/api/admin/mensajes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ asignado_a: nuevoValor }),
    });
    if (!res.ok) {
      sileo.error({ title: "No se pudo asignar el mensaje" });
      router.refresh();
    } else {
      sileo.success({ title: "Asignación actualizada" });
    }
  }

  async function handleResponder(id: string) {
    if (!respuesta.trim()) return;
    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/mensajes/${id}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ respuesta }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Error al responder");

      setMensajes((prev) =>
        prev.map((m) =>
          m.id === id ? { ...m, estado: "respondido", respondido_en: new Date().toISOString() } : m
        )
      );
      setAbierto(null);
      setRespuesta("");
      router.refresh();
      sileo.success({ title: "Respuesta enviada" });
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "Error al responder" });
    } finally {
      setEnviando(false);
    }
  }

  if (mensajes.length === 0) {
    return (
      <div>
        <h1 className="font-heading text-2xl text-foreground mb-1">Mensajes de contacto</h1>
        <p className="text-muted-foreground text-sm mb-6">
          Los mensajes del formulario de Contacto llegan acá.
        </p>
        <div className="bg-card rounded-xl border border-border py-16 text-center">
          <Mail className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
          <p className="text-muted-foreground">Todavía no hay mensajes.</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl text-foreground mb-1">Mensajes de contacto</h1>
      <p className="text-muted-foreground text-sm mb-6">
        Responde desde acá — la respuesta se envía directo al correo del cliente.
      </p>

      <div className="flex flex-col gap-3">
        {mensajes.map((m) => (
          <div key={m.id} className="bg-card rounded-xl border border-border p-5">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <p className="font-semibold text-foreground flex items-center gap-2">
                  {m.nombre}
                  {m.estado === "respondido" && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Respondido
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-3 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Mail className="h-3 w-3" /> {m.email}
                  </span>
                  {m.telefono && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {m.telefono}
                    </span>
                  )}
                </p>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {formatDate(m.created_at)}
              </span>
            </div>

            <p className="text-sm text-foreground bg-muted rounded-lg p-3 mb-3">{m.mensaje}</p>

            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs text-muted-foreground shrink-0">Asignado a</span>
              <Select
                value={m.asignado_a ?? SIN_ASIGNAR}
                onValueChange={(v) => v && handleAsignar(m.id, v)}
              >
                <SelectTrigger size="sm" className="w-48">
                  <SelectValue placeholder="Sin asignar">
                    {(v: string) =>
                      v === SIN_ASIGNAR
                        ? "Sin asignar"
                        : (usuarios.find((u) => u.id === v)?.nombre_completo ?? "Sin asignar")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SIN_ASIGNAR}>Sin asignar</SelectItem>
                  {usuarios.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.nombre_completo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {abierto === m.id ? (
              <div className="flex flex-col gap-2">
                <Textarea
                  rows={3}
                  placeholder="Escribe tu respuesta..."
                  value={respuesta}
                  onChange={(e) => setRespuesta(e.target.value)}
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAbierto(null);
                      setRespuesta("");
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleResponder(m.id)}
                    disabled={enviando || !respuesta.trim()}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {enviando ? "Enviando..." : "Enviar respuesta"}
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setAbierto(m.id)}
                className={cn(
                  "text-xs font-medium hover:underline",
                  m.estado === "respondido" ? "text-muted-foreground" : "text-primary"
                )}
              >
                {m.estado === "respondido" ? "Responder de nuevo" : "Responder"}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
