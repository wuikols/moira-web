"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { sileo } from "sileo";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

const LADO_MAX = 512;

function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Recorta/comprime en el navegador antes de subir — no es un requisito de
 * seguridad, solo evita acumular archivos pesados en Storage. El servidor
 * igual valida un tope duro de 2MB por si esto falla o se salta. */
function redimensionarEnCliente(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = document.createElement("img");
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const lado = Math.min(LADO_MAX, Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = lado;
      canvas.height = lado;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve(file);
        return;
      }
      const escala = lado / Math.max(img.width, img.height);
      const w = img.width * escala;
      const h = img.height * escala;
      ctx.drawImage(img, (lado - w) / 2, (lado - h) / 2, w, h);
      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          resolve(blob ?? file);
        },
        "image/jpeg",
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen"));
    };
    img.src = url;
  });
}

export default function PerfilFoto({
  avatarUrlActual,
  nombre,
}: {
  avatarUrlActual: string | null;
  nombre: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(avatarUrlActual);
  const [subiendo, setSubiendo] = useState(false);

  async function handleArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setSubiendo(true);
    try {
      const recortada = await redimensionarEnCliente(file);
      const formData = new FormData();
      formData.append("foto", recortada, "avatar.jpg");

      const res = await fetch("/api/admin/perfil/foto", { method: "POST", body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "No se pudo subir la foto");
      }
      const { url } = await res.json();
      setPreview(url);
      sileo.success({ title: "Foto de perfil actualizada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo subir la foto" });
    } finally {
      setSubiendo(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex items-center gap-4">
      {preview ? (
        <Image
          src={preview}
          alt={nombre}
          width={64}
          height={64}
          className="h-16 w-16 rounded-full object-cover shrink-0"
        />
      ) : (
        <div className="h-16 w-16 rounded-full bg-primary/10 text-primary text-lg font-bold flex items-center justify-center shrink-0">
          {iniciales(nombre)}
        </div>
      )}
      <div>
        <h2 className="font-semibold text-foreground mb-1">Foto de perfil</h2>
        <p className="text-xs text-muted-foreground mb-2">JPG, PNG o WebP. Máx. 2MB.</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={subiendo}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="h-3.5 w-3.5" />
          {subiendo ? "Subiendo..." : "Cambiar foto"}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleArchivo}
        />
      </div>
    </div>
  );
}
