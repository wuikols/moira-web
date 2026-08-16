"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { sileo } from "sileo";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createClient } from "@/lib/supabase/client";
import type { BodegaItem, BodegaItemTipo } from "@/types";

const TIPOS: { valor: BodegaItemTipo; label: string }[] = [
  { valor: "activo", label: "Activo (reutilizable)" },
  { valor: "consumible", label: "Consumible" },
];

export default function BodegaItemForm({
  item,
  fotoUrl,
}: {
  item?: BodegaItem;
  fotoUrl?: string | null;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const esEdicion = !!item;

  const [nombre, setNombre] = useState(item?.nombre ?? "");
  const [categoria, setCategoria] = useState(item?.categoria ?? "");
  const [tipo, setTipo] = useState<BodegaItemTipo>(item?.tipo ?? "activo");
  const [sku, setSku] = useState(item?.sku ?? "");
  const [stockMinimo, setStockMinimo] = useState(String(item?.stock_minimo ?? 0));
  const [stockInicial, setStockInicial] = useState("0");
  const [notas, setNotas] = useState(item?.notas ?? "");
  const [fotoPath, setFotoPath] = useState(item?.foto_path ?? "");
  const [fotoPreview, setFotoPreview] = useState<string | null>(fotoUrl ?? null);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [guardando, setGuardando] = useState(false);

  async function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoFoto(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop();
      const path = `bodega/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("imagenes").upload(path, file, { upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("imagenes").getPublicUrl(path);
      setFotoPath(path);
      setFotoPreview(data.publicUrl);
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo subir la foto" });
    } finally {
      setSubiendoFoto(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function quitarFoto() {
    setFotoPath("");
    setFotoPreview(null);
  }

  async function handleGuardar() {
    if (!nombre.trim()) {
      sileo.error({ title: "El nombre es obligatorio" });
      return;
    }

    const minimo = Number(stockMinimo);
    if (!Number.isInteger(minimo) || minimo < 0) {
      sileo.error({ title: "El stock mínimo debe ser un número entero, 0 o mayor" });
      return;
    }

    setGuardando(true);
    try {
      const body: Record<string, unknown> = {
        nombre,
        categoria: categoria || undefined,
        tipo,
        stock_minimo: minimo,
        sku: sku || undefined,
        foto_path: fotoPath || undefined,
        notas: notas || undefined,
      };

      if (!esEdicion) {
        const inicial = Number(stockInicial);
        body.stock_inicial = Number.isInteger(inicial) && inicial >= 0 ? inicial : 0;
      }

      const res = await fetch(esEdicion ? `/api/admin/bodega/${item.id}` : "/api/admin/bodega", {
        method: esEdicion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al guardar");

      sileo.success({ title: esEdicion ? "Ítem actualizado" : "Ítem creado" });

      if (esEdicion) {
        router.refresh();
      } else {
        router.push(`/admin/bodega/${data.id}`);
      }
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <h2 className="font-semibold text-foreground">
        {esEdicion ? "Datos del ítem" : "Nuevo ítem de bodega"}
      </h2>

      <div className="flex flex-col gap-1.5">
        <Label>Foto (opcional)</Label>
        {fotoPreview ? (
          <div className="relative w-32 h-32 rounded-lg overflow-hidden border border-border">
            <Image src={fotoPreview} alt={nombre} fill className="object-cover" sizes="128px" />
            <button
              type="button"
              onClick={quitarFoto}
              className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-black/80"
              title="Quitar foto"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <Input ref={fileRef} type="file" accept="image/*" onChange={handleFoto} disabled={subiendoFoto} />
        )}
        {subiendoFoto && (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Upload className="h-3 w-3 animate-bounce" /> Subiendo...
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="nombre">Nombre</Label>
        <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Silla Tiffany blanca" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="categoria">Categoría</Label>
          <Input
            id="categoria"
            placeholder="Ej: mobiliario, decoración"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Tipo</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as BodegaItemTipo)}>
            <SelectTrigger>
              <SelectValue>{(v: BodegaItemTipo) => TIPOS.find((t) => t.valor === v)?.label}</SelectValue>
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
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sku">SKU (opcional)</Label>
          <Input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="stock_minimo">Stock mínimo (alerta)</Label>
          <Input
            id="stock_minimo"
            type="number"
            min={0}
            value={stockMinimo}
            onChange={(e) => setStockMinimo(e.target.value)}
          />
        </div>
      </div>

      {!esEdicion && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="stock_inicial">Stock inicial</Label>
          <Input
            id="stock_inicial"
            type="number"
            min={0}
            value={stockInicial}
            onChange={(e) => setStockInicial(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Cuántas unidades entran a bodega ahora. Después podrás registrar entradas, ajustes o bajas desde el detalle del ítem.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notas">Notas</Label>
        <Textarea id="notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>

      <Button onClick={handleGuardar} disabled={guardando || subiendoFoto} className="w-full">
        {guardando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Crear ítem"}
      </Button>
    </div>
  );
}
