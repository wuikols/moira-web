"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Trash2, Upload, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { createClient } from "@/lib/supabase/client";
import type { HeroSlide } from "@/types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

function urlPublicaImagen(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/imagenes/${path}`;
}

function SlideCard({ slide }: { slide: HeroSlide }) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(slide.titulo);
  const [script, setScript] = useState(slide.script ?? "");
  const [descripcion, setDescripcion] = useState(slide.descripcion);
  const [flip, setFlip] = useState(slide.flip);
  const [orden, setOrden] = useState(String(slide.orden));
  const [activo, setActivo] = useState(slide.activo);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("hero_slides")
      .update({
        titulo,
        script: script || null,
        descripcion,
        flip,
        orden: Number(orden) || 0,
        activo,
      })
      .eq("id", slide.id);
    setGuardando(false);
    if (error) {
      alert("No se pudo guardar: " + error.message);
      return;
    }
    router.refresh();
  }

  async function eliminar() {
    if (!confirm("¿Eliminar esta diapositiva del slider?")) return;
    const supabase = createClient();
    await supabase.storage.from("imagenes").remove([slide.imagen_path]);
    await supabase.from("hero_slides").delete().eq("id", slide.id);
    router.refresh();
  }

  return (
    <div className="bg-card rounded-xl border border-border p-4 flex flex-col md:flex-row gap-4">
      <div className="relative w-full md:w-40 h-28 shrink-0 rounded-lg overflow-hidden border border-border">
        <Image
          src={urlPublicaImagen(slide.imagen_path)}
          alt={titulo}
          fill
          className="object-cover"
          sizes="160px"
        />
      </div>

      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>Título</Label>
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Texto script (cursiva, opcional)</Label>
          <Input value={script} onChange={(e) => setScript(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label>Descripción</Label>
          <Textarea rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Orden</Label>
          <Input type="number" value={orden} onChange={(e) => setOrden(e.target.value)} />
        </div>
        <div className="flex flex-col gap-3 justify-end pb-1">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={flip} onCheckedChange={(v) => setFlip(!!v)} />
            Imagen a la izquierda (en vez de la derecha)
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={activo} onCheckedChange={(v) => setActivo(!!v)} />
            Activa en el sitio
          </label>
        </div>
      </div>

      <div className="flex md:flex-col gap-2 shrink-0">
        <Button size="sm" onClick={guardar} disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar"}
        </Button>
        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={eliminar}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export default function SliderManager({ slides }: { slides: HeroSlide[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState("");
  const [script, setScript] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [flip, setFlip] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !titulo || !descripcion) {
      setError("Completa título y descripción antes de subir la imagen.");
      return;
    }
    setError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop();
      const path = `slider/${Date.now()}.${ext}`;

      const { error: storageErr } = await supabase.storage
        .from("imagenes")
        .upload(path, file, { upsert: false });
      if (storageErr) throw storageErr;

      const { error: dbErr } = await supabase.from("hero_slides").insert({
        imagen_path: path,
        titulo,
        script: script || null,
        descripcion,
        flip,
        orden: slides.length,
        activo: true,
      });
      if (dbErr) throw dbErr;

      setTitulo("");
      setScript("");
      setDescripcion("");
      setFlip(false);
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card rounded-xl border border-border p-5">
        <h2 className="font-semibold text-foreground mb-4">Nueva diapositiva</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="flex flex-col gap-1.5">
            <Label>Título</Label>
            <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: El evento que estaba escrito para ti" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Texto script (cursiva, opcional)</Label>
            <Input value={script} onChange={(e) => setScript(e.target.value)} placeholder="Ej: para tu momento especial" />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label>Descripción</Label>
            <Textarea rows={2} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox checked={flip} onCheckedChange={(v) => setFlip(!!v)} />
            Imagen a la izquierda
          </label>
          <div className="flex flex-col gap-1.5">
            <Label>Imagen (sube al final, crea la diapositiva)</Label>
            <Input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              disabled={uploading || !titulo || !descripcion}
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded px-3 py-2">{error}</p>
        )}
        {uploading && (
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Upload className="h-3.5 w-3.5 animate-bounce" /> Subiendo...
          </p>
        )}
      </div>

      {slides.length === 0 ? (
        <div className="bg-card rounded-xl border border-border py-12 text-center">
          <GripVertical className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
          <p className="text-muted-foreground">
            Sin diapositivas propias todavía — el sitio muestra las 5 de respaldo por defecto.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {slides.map((s) => (
            <SlideCard key={s.id} slide={s} />
          ))}
        </div>
      )}
    </div>
  );
}
