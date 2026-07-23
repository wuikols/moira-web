"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { sileo } from "sileo";
import EmojiPicker, { EmojiStyle, type EmojiClickData } from "emoji-picker-react";
import { Smile, Contact, Paperclip, Image as ImageIcon, FileText, Music, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import WhatsappUbicacion from "@/components/admin/WhatsappUbicacion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatHoraMensaje } from "@/lib/utils";
import type { WhatsappConversacion, WhatsappMensaje, WhatsappPlantilla, UsuarioCrmBasico } from "@/types";

const VENTANA_HORAS = 24;
const SIN_ASIGNAR = "sin_asignar";

function renderContenidoMensaje(m: WhatsappMensaje) {
  if (m.mediaUrl) {
    if (m.tipo === "imagen") {
      return (
        <div className="relative w-56 h-56 rounded-lg overflow-hidden">
          <Image src={m.mediaUrl} alt={m.contenido ?? "Imagen"} fill sizes="224px" className="object-cover" />
        </div>
      );
    }
    if (m.tipo === "audio") {
      return <audio controls src={m.mediaUrl} className="max-w-[240px]" />;
    }
    if (m.tipo === "video") {
      return <video controls src={m.mediaUrl} className="max-w-xs rounded-lg" />;
    }
    if (m.tipo === "documento") {
      return (
        <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="underline">
          {m.contenido || "Ver documento"}
        </a>
      );
    }
  }
  return m.contenido ?? `[${m.tipo}]`;
}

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
  const [modo, setModo] = useState(conversacion.modo);
  const [leido, setLeido] = useState(conversacion.leido);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [textoEditado, setTextoEditado] = useState("");
  const finDeMensajesRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tipoAdjunto, setTipoAdjunto] = useState<"imagen" | "documento" | "audio" | "video" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMensajes(mensajesIniciales), [mensajesIniciales]);

  useEffect(() => {
    finDeMensajesRef.current?.scrollIntoView({ block: "end" });
  }, [mensajes]);

  // Date.now() aquí es intencional: es solo una lectura puntual para decidir
  // si mostrar el input libre o forzar plantilla, no un reloj en vivo — no
  // necesita re-evaluarse salvo que este componente vuelva a renderizar.
  const dentroDeVentana =
    !!conversacion.ultima_entrada_cliente_en &&
    // eslint-disable-next-line react-hooks/purity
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

  async function handleToggleModo() {
    const nuevoModo = modo === "agente_ia" ? "humano" : "agente_ia";
    setModo(nuevoModo);
    try {
      await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modo: nuevoModo }),
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo cambiar el modo" });
    }
  }

  async function handleToggleLeido() {
    const nuevoLeido = !leido;
    setLeido(nuevoLeido);
    try {
      await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leido: nuevoLeido }),
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo cambiar el estado de leído" });
    }
  }

  async function handleGuardarEdicion(mensajeId: string) {
    try {
      const res = await fetch(`/api/admin/whatsapp/mensajes/${mensajeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contenido: textoEditado }),
      });
      if (!res.ok) throw new Error();
      setEditandoId(null);
      sileo.success({ title: "Mensaje corregido" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar la corrección" });
    }
  }

  function handleEmojiClick(data: EmojiClickData) {
    const textarea = textareaRef.current;
    if (!textarea) {
      setTexto((t) => t + data.emoji);
      return;
    }
    const inicio = textarea.selectionStart ?? texto.length;
    const fin = textarea.selectionEnd ?? texto.length;
    setTexto(texto.slice(0, inicio) + data.emoji + texto.slice(fin));
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(inicio + data.emoji.length, inicio + data.emoji.length);
    });
  }

  async function handleEnviarUbicacion(place: { direccion: string; lat: number; lng: number }) {
    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ubicacion: place }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar la ubicación");
      sileo.success({ title: "Ubicación enviada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }

  async function handleEnviarContacto() {
    setEnviando(true);
    try {
      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/mensajes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacto: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el contacto");
      sileo.success({ title: "Contacto enviado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
    }
  }

  const ACCEPT_POR_TIPO: Record<string, string> = {
    imagen: "image/jpeg,image/png",
    documento: ".txt,.xls,.xlsx,.doc,.docx,.ppt,.pptx,.pdf",
    audio: "audio/aac,audio/amr,audio/mpeg,audio/mp4,audio/ogg",
    video: "video/3gpp,video/mp4",
  };

  function abrirSelectorArchivo(tipo: "imagen" | "documento" | "audio" | "video") {
    setTipoAdjunto(tipo);
    requestAnimationFrame(() => fileInputRef.current?.click());
  }

  async function handleArchivoElegido(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !tipoAdjunto) return;

    setEnviando(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("tipo", tipoAdjunto);

      const res = await fetch(`/api/admin/whatsapp/conversaciones/${conversacion.id}/media`, {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo enviar el archivo");
      sileo.success({ title: "Archivo enviado" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo enviar" });
    } finally {
      setEnviando(false);
      setTipoAdjunto(null);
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
      <div className="bg-card rounded-xl border border-border p-4 flex items-center gap-3 flex-wrap">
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

        <Button
          type="button"
          size="sm"
          variant={modo === "agente_ia" ? "default" : "outline"}
          onClick={handleToggleModo}
        >
          {modo === "agente_ia" ? "🤖 Bot activo" : "🙋 Tomaste el control"}
        </Button>

        <Button type="button" size="sm" variant="outline" onClick={handleToggleLeido}>
          {leido ? "Marcar como no leído" : "Marcar como leído"}
        </Button>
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
              {editandoId === m.id ? (
                <div className="flex flex-col gap-1.5 w-full">
                  <Textarea
                    rows={2}
                    value={textoEditado}
                    onChange={(e) => setTextoEditado(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleGuardarEdicion(m.id)}>Guardar</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditandoId(null)}>Cancelar</Button>
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    "rounded-2xl px-4 py-2 text-sm group relative",
                    m.direccion === "saliente"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted text-foreground rounded-bl-sm"
                  )}
                >
                  {renderContenidoMensaje(m)}
                  {m.direccion === "saliente" && (
                    <button
                      type="button"
                      className="text-[10px] underline opacity-60 hover:opacity-100 block mt-1"
                      onClick={() => {
                        setEditandoId(m.id);
                        setTextoEditado(m.contenido ?? "");
                      }}
                    >
                      Editar
                    </button>
                  )}
                </div>
              )}
              <span className="text-[10px] text-muted-foreground mt-0.5 px-1">
                {formatHoraMensaje(m.created_at)}
                {m.direccion === "saliente" && m.estado_entrega && ` · ${m.estado_entrega}`}
              </span>
            </div>
          ))
        )}
        <div ref={finDeMensajesRef} />
      </div>

      <div className="bg-card rounded-xl border border-border p-4 flex flex-col gap-3">
        {dentroDeVentana ? (
          <>
            <Textarea
              ref={textareaRef}
              rows={2}
              placeholder="Escribe un mensaje..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleEnviar();
                }
              }}
            />
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept={tipoAdjunto ? ACCEPT_POR_TIPO[tipoAdjunto] : undefined}
                onChange={handleArchivoElegido}
              />
              <DropdownMenu>
                <DropdownMenuTrigger
                  disabled={enviando}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Paperclip className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("imagen")}>
                    <ImageIcon className="h-4 w-4 mr-2" /> Imagen
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("documento")}>
                    <FileText className="h-4 w-4 mr-2" /> Documento
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("audio")}>
                    <Music className="h-4 w-4 mr-2" /> Audio
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => abrirSelectorArchivo("video")}>
                    <Video className="h-4 w-4 mr-2" /> Video
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Popover>
                <PopoverTrigger className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none">
                  <Smile className="h-4 w-4" />
                </PopoverTrigger>
                <PopoverContent className="p-0 w-auto border-none">
                  <EmojiPicker onEmojiClick={handleEmojiClick} emojiStyle={EmojiStyle.NATIVE} />
                </PopoverContent>
              </Popover>
              <WhatsappUbicacion onEnviar={handleEnviarUbicacion} enviando={enviando} />
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleEnviarContacto}
                disabled={enviando}
              >
                <Contact className="h-4 w-4" />
              </Button>
              <Button onClick={handleEnviar} disabled={enviando} className="w-fit">
                {enviando ? "Enviando..." : "Enviar"}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Han pasado más de 24 horas desde el último mensaje del cliente — WhatsApp exige usar
              una plantilla aprobada para poder escribirle de nuevo.
            </p>
            {plantillas.length === 0 ? (
              <p className="text-xs text-destructive">
                No hay plantillas aprobadas cargadas. Ve a &quot;Plantillas&quot; para agregar una.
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
