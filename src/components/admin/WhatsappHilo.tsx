"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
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
import type { WhatsappConversacion, WhatsappMensaje, WhatsappPlantilla, UsuarioCrmBasico } from "@/types";

const VENTANA_HORAS = 24;
const SIN_ASIGNAR = "sin_asignar";

export default function WhatsappHilo({
  conversacion,
  mensajesIniciales,
  plantillas,
  usuarios,
}: {
  conversacion: WhatsappConversacion;
  mensajesIniciales: WhatsappMensaje[];
  plantillas: WhatsappPlantilla[];
  usuarios: UsuarioCrmBasico[];
}) {
  const router = useRouter();
  const [mensajes, setMensajes] = useState(mensajesIniciales);
  const [texto, setTexto] = useState("");
  const [plantillaId, setPlantillaId] = useState("");
  const [asignadoA, setAsignadoA] = useState(conversacion.asignado_a ?? SIN_ASIGNAR);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => setMensajes(mensajesIniciales), [mensajesIniciales]);

  const dentroDeVentana =
    !!conversacion.ultima_entrada_cliente_en &&
    Date.now() - new Date(conversacion.ultima_entrada_cliente_en).getTime() <
      VENTANA_HORAS * 60 * 60 * 1000;

  async function handleAsignar(v: string) {
    setAsignadoA(v);
    try {
      await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asignado_a: v === SIN_ASIGNAR ? null : v }),
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo asignar la conversación" });
    }
  }

  async function handleEnviar() {
    if (dentroDeVentana && !texto.trim()) {
      sileo.error({ title: "Escribe un mensaje" });
      return;
    }
    if (!dentroDeVentana && !plantillaId) {
      sileo.error({ title: "Selecciona una plantilla" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          dentroDeVentana ? { contenido: texto } : { plantilla_id: plantillaId }
        ),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el mensaje");

      setTexto("");
      setPlantillaId("");
      sileo.success({ title: "Mensaje enviado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-card rounded-xl border border-border p-4 flex items-center gap-3">
        <span className="text-sm text-muted-foreground shrink-0">Asignado a</span>
        <Select value={asignadoA} onValueChange={(v) => v && handleAsignar(v)}>
          <SelectTrigger size="sm" className="w-56">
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

      <div className="bg-card rounded-xl border border-border p-4 flex flex-col gap-3 max-h-[28rem] overflow-y-auto">
        {mensajes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Sin mensajes todavía.</p>
        ) : (
          mensajes.map((m) => (
            <div
              key={m.id}
              className={cn("flex flex-col max-w-[75%]", m.direccion === "saliente" ? "self-end items-end" : "self-start items-start")}
            >
              <div
                className={cn(
                  "rounded-2xl px-4 py-2 text-sm",
                  m.direccion === "saliente"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm"
                )}
              >
                {m.contenido ?? `[${m.tipo}]`}
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5 px-1">
                {formatDate(m.created_at)}
                {m.direccion === "saliente" && m.estado_entrega && ` · ${m.estado_entrega}`}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="bg-card rounded-xl border border-border p-4 flex flex-col gap-3">
        {dentroDeVentana ? (
          <>
            <Textarea
              rows={2}
              placeholder="Escribe un mensaje..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            <Button onClick={handleEnviar} disabled={enviando} className="w-fit">
              {enviando ? "Enviando..." : "Enviar"}
            </Button>
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Han pasado más de 24 horas desde el último mensaje del cliente — WhatsApp exige usar
              una plantilla aprobada para poder escribirle de nuevo.
            </p>
            {plantillas.length === 0 ? (
              <p className="text-xs text-destructive">
                No hay plantillas aprobadas cargadas. Ve a "Plantillas" para agregar una.
              </p>
            ) : (
              <Select value={plantillaId} onValueChange={(v) => setPlantillaId(v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una plantilla">
                    {() => plantillas.find((p) => p.id === plantillaId)?.nombre}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {plantillas.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button onClick={handleEnviar} disabled={enviando || plantillas.length === 0} className="w-fit">
              {enviando ? "Enviando..." : "Enviar plantilla"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
