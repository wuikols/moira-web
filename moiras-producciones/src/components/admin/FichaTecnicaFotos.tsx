"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { FichaTecnicaFoto } from "@/types";

export default function FichaTecnicaFotos({
  fichaTecnicaId,
  fotos,
  puedeEditar,
}: {
  fichaTecnicaId: string;
  fotos: FichaTecnicaFoto[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [archivo, setArchivo] = useState<File | null>(null);
  const [descripcion, setDescripcion] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [accionandoId, setAccionandoId] = useState<string | null>(null);

  async function handleSubir() {
    if (!archivo) {
      sileo.error({ title: "Selecciona una foto" });
      return;
    }
    setSubiendo(true);
    try {
      const formData = new FormData();
      formData.set("archivo", archivo);
      if (descripcion.trim()) formData.set("descripcion", descripcion.trim());

      const res = await fetch(`/api/admin/fichas-tecnicas/${fichaTecnicaId}/fotos`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al subir la foto");

      sileo.success({ title: "Foto subida" });
      setDescripcion("");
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
      const res = await fetch(`/api/admin/fichas-tecnicas/fotos/${id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error ?? "No se pudo generar el link");
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo abrir la foto" });
    } finally {
      setAccionandoId(null);
    }
  }

  async function handleEliminar(id: string) {
    setAccionandoId(id);
    try {
      const res = await fetch(`/api/admin/fichas-tecnicas/fotos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo eliminar");
      sileo.success({ title: "Foto eliminada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo eliminar" });
    } finally {
      setAccionandoId(null);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">Fotos del lugar</h2>

      {fotos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin fotos todavía.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {fotos.map((foto) => (
            <div
              key={foto.id}
              className="flex items-center justify-between text-sm py-2 border-b border-border last:border-0"
            >
              <p className="text-foreground">{foto.descripcion || "Sin descripción"}</p>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" disabled={accionandoId === foto.id} onClick={() => handleVer(foto.id)}>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                {puedeEditar && (
                  <Button variant="ghost" size="icon" disabled={accionandoId === foto.id} onClick={() => handleEliminar(foto.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {puedeEditar && (
        <div className="border-t border-border pt-4 flex flex-col gap-3">
          <Label>Agregar foto</Label>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="foto-descripcion" className="text-xs">
              Descripción (opcional)
            </Label>
            <Input
              id="foto-descripcion"
              placeholder="Ej. Vista desde la entrada"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </div>
          <Input
            key={archivo ? "con-archivo" : "sin-archivo"}
            type="file"
            accept="image/*"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          />
          <Button onClick={handleSubir} disabled={subiendo} variant="outline">
            {subiendo ? "Subiendo..." : "Subir foto"}
          </Button>
        </div>
      )}
    </div>
  );
}
