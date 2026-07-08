"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2, Star, Upload, PlayCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import { parseVideoUrl } from "@/lib/video";
import type { PortafolioItem, EventoTipo, PortafolioTipoMedia } from "@/types";

const TIPOS: { valor: EventoTipo; label: string }[] = [
  { valor: "boda", label: "Boda" },
  { valor: "graduacion", label: "Graduación" },
  { valor: "cumpleanos", label: "Cumpleaños" },
  { valor: "corporativo", label: "Corporativo" },
  { valor: "otro", label: "Otro" },
];

const TIPOS_MEDIA: { valor: PortafolioTipoMedia; label: string }[] = [
  { valor: "imagen", label: "Imagen" },
  { valor: "video", label: "Video (YouTube/Vimeo)" },
];

export default function PortafolioManager({ items }: { items: PortafolioItem[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState("");
  const [tipoEvento, setTipoEvento] = useState<EventoTipo>("boda");
  const [tipoMedia, setTipoMedia] = useState<PortafolioTipoMedia>("imagen");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !titulo) {
      setError("Ingresa un título antes de subir la imagen.");
      return;
    }
    if (tipoMedia === "video" && !parseVideoUrl(videoUrl)) {
      setError("Pega un link válido de YouTube o Vimeo antes de subir la miniatura.");
      return;
    }
    setError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop();
      const path = `portafolio/${Date.now()}.${ext}`;

      const { error: storageErr } = await supabase.storage
        .from("imagenes")
        .upload(path, file, { upsert: false });

      if (storageErr) throw storageErr;

      const { data: { publicUrl } } = supabase.storage
        .from("imagenes")
        .getPublicUrl(path);

      const { error: dbErr } = await supabase.from("portafolio").insert({
        titulo,
        tipo_evento: tipoEvento,
        imagen_url: publicUrl,
        destacado: false,
        orden: items.length + 1,
        tipo_media: tipoMedia,
        video_url: tipoMedia === "video" ? videoUrl.trim() : null,
      });

      if (dbErr) throw dbErr;

      setTitulo("");
      setVideoUrl("");
      setTipoMedia("imagen");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id: string, imagenUrl: string) {
    if (!confirm("¿Eliminar esta imagen del portafolio?")) return;
    const supabase = createClient();

    // Extraer path del storage
    const urlParts = imagenUrl.split("/imagenes/");
    if (urlParts[1]) {
      await supabase.storage.from("imagenes").remove([`portafolio/${urlParts[1]}`]);
    }

    await supabase.from("portafolio").delete().eq("id", id);
    router.refresh();
  }

  async function handleToggleDestacado(item: PortafolioItem) {
    const supabase = createClient();
    await supabase
      .from("portafolio")
      .update({ destacado: !item.destacado })
      .eq("id", item.id);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Upload form */}
      <div className="bg-card rounded-xl border border-border p-5">
        <h2 className="font-semibold text-foreground mb-4">Agregar al portafolio</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="titulo">Título</Label>
            <Input
              id="titulo"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Boda en viñedo"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Tipo de evento</Label>
            <Select
              value={tipoEvento}
              onValueChange={(v) => setTipoEvento(v as EventoTipo)}
            >
              <SelectTrigger>
                <SelectValue>
                  {(v: EventoTipo) => TIPOS.find((t) => t.valor === v)?.label}
                </SelectValue>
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
            <Label>Formato</Label>
            <Select
              value={tipoMedia}
              onValueChange={(v) => setTipoMedia(v as PortafolioTipoMedia)}
            >
              <SelectTrigger>
                <SelectValue>
                  {(v: PortafolioTipoMedia) => TIPOS_MEDIA.find((t) => t.valor === v)?.label}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TIPOS_MEDIA.map((t) => (
                  <SelectItem key={t.valor} value={t.valor}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{tipoMedia === "video" ? "Foto de portada" : "Imagen"}</Label>
            <Input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              disabled={uploading || !titulo || (tipoMedia === "video" && !videoUrl)}
            />
          </div>
        </div>

        {tipoMedia === "video" && (
          <div className="flex flex-col gap-1.5 mb-4">
            <Label htmlFor="video_url">Link del video (YouTube o Vimeo)</Label>
            <Input
              id="video_url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <p className="text-xs text-muted-foreground">
              La imagen que subas abajo se usa como portada; al hacer clic se reproduce este video.
            </p>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded px-3 py-2">
            {error}
          </p>
        )}

        {uploading && (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Upload className="h-3.5 w-3.5 animate-bounce" />
            Subiendo...
          </p>
        )}
      </div>

      {/* Grid de imágenes */}
      {items.length === 0 ? (
        <div className="bg-card rounded-xl border border-border py-16 text-center">
          <p className="text-4xl mb-3">🖼️</p>
          <p className="text-muted-foreground">
            El portafolio está vacío. Sube el primer contenido arriba.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="relative group overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="relative aspect-square">
                <Image
                  src={item.imagen_url}
                  alt={item.titulo}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
                {item.tipo_media === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <PlayCircle className="h-10 w-10 text-white drop-shadow" />
                  </div>
                )}
              </div>

              {/* Overlay on hover */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button
                  onClick={() => handleToggleDestacado(item)}
                  className={`p-2 rounded-full ${
                    item.destacado
                      ? "bg-accent text-white"
                      : "bg-white/20 text-white"
                  }`}
                  title={item.destacado ? "Quitar destacado" : "Destacar"}
                >
                  <Star className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(item.id, item.imagen_url)}
                  className="p-2 rounded-full bg-destructive/80 text-white hover:bg-destructive transition-colors"
                  title="Eliminar"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="p-2">
                <p className="text-xs font-medium text-foreground line-clamp-1">
                  {item.titulo}
                </p>
                <p className="text-xs text-muted-foreground capitalize">
                  {item.tipo_evento}
                  {item.destacado && " ⭐"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
