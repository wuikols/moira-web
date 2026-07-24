"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { isValidRutCL } from "@/lib/utils";
import type { Cliente } from "@/types";
import SelectorUbicacionChile from "./SelectorUbicacionChile";

interface ClienteEncontrado {
  id: string;
  nombre?: string;
  razon_social?: string;
  rut?: string;
  direccion?: string;
  comuna?: string;
  giro?: string;
}

export default function ClienteCotizanteForm({ cliente }: { cliente: Cliente }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(cliente.nombre ?? "");
  const [razonSocial, setRazonSocial] = useState(cliente.razon_social ?? "");
  const [rut, setRut] = useState(cliente.rut ?? "");
  const [direccion, setDireccion] = useState(cliente.direccion ?? "");
  const [comuna, setComuna] = useState(cliente.comuna ?? "");
  const [giro, setGiro] = useState(cliente.giro ?? "");
  const [guardando, setGuardando] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [encontrado, setEncontrado] = useState<ClienteEncontrado | null>(null);

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/[^0-9Kk]/g, "");
    if (raw.length > 1) {
      const dv = raw.slice(-1);
      let num = raw.slice(0, -1);
      num = num.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      raw = `${num}-${dv}`.toUpperCase();
    }
    setRut(raw);
    setEncontrado(null);
  };

  async function handleRutBlur() {
    if (!rut.trim() || !isValidRutCL(rut)) return;
    setBuscando(true);
    try {
      const res = await fetch(`/api/admin/clientes/buscar?rut=${encodeURIComponent(rut)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.cliente && data.cliente.id !== cliente.id) {
        setEncontrado(data.cliente);
      }
    } finally {
      setBuscando(false);
    }
  }

  function usarEncontrado() {
    if (!encontrado) return;
    setNombre(encontrado.nombre ?? "");
    setRazonSocial(encontrado.razon_social ?? "");
    setDireccion(encontrado.direccion ?? "");
    setComuna(encontrado.comuna ?? "");
    setGiro(encontrado.giro ?? "");
    setEncontrado(null);
  }

  async function handleGuardar() {
    if (rut.trim() && !isValidRutCL(rut)) {
      sileo.error({ title: "El RUT ingresado no es válido" });
      return;
    }
    setGuardando(true);
    try {
      const res = await fetch(`/api/admin/clientes/${cliente.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: nombre || undefined,
          razon_social: razonSocial || undefined,
          rut: rut || undefined,
          direccion: direccion || undefined,
          comuna: comuna || undefined,
          giro: giro || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo guardar" });
        return;
      }
      sileo.success({ title: "Datos del cliente guardados" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo guardar, intenta nuevamente" });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-foreground">Datos del cliente cotizante</h2>
          <p className="text-sm text-muted-foreground">
            Complétalos una vez que hayas conversado con el cliente — quedan listos para la
            Cotización y para cuando firme el Contrato.
          </p>
        </div>
        <Link
          href={`/admin/clientes?cliente=${cliente.id}`}
          className="shrink-0 inline-flex items-center gap-1.5 text-sm text-primary hover:underline whitespace-nowrap"
        >
          Ver ficha del cliente
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-nombre">Nombre</Label>
          <Input id="cc-nombre" value={nombre} onChange={(e) => setNombre(e.target.value.toUpperCase())} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-razon">Razón Social (si es empresa)</Label>
          <Input id="cc-razon" value={razonSocial} onChange={(e) => setRazonSocial(e.target.value.toUpperCase())} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-rut">RUT</Label>
          <Input id="cc-rut" placeholder="12.345.678-9" value={rut} onChange={handleRutChange} onBlur={handleRutBlur} />
          {rut.length > 3 && !isValidRutCL(rut) && (
            <span className="text-xs text-destructive">El RUT ingresado no es válido.</span>
          )}
          {buscando && <span className="text-xs text-muted-foreground">Buscando...</span>}
          {encontrado && (
            <div className="text-xs bg-accent/10 border border-accent/30 rounded-lg p-2.5 flex flex-col gap-1.5">
              <span>
                Ya existe un cliente con este RUT: <strong>{encontrado.razon_social || encontrado.nombre}</strong>
              </span>
              <button
                type="button"
                onClick={usarEncontrado}
                className="self-start text-primary font-medium hover:underline"
              >
                Usar esos datos
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cc-giro">Giro (si es empresa)</Label>
          <Input id="cc-giro" value={giro} onChange={(e) => setGiro(e.target.value.toUpperCase())} />
        </div>
      </div>

      <SelectorUbicacionChile comuna={comuna} onChange={setComuna} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="cc-direccion">Dirección</Label>
        <Input id="cc-direccion" value={direccion} onChange={(e) => setDireccion(e.target.value.toUpperCase())} />
      </div>

      <Button onClick={handleGuardar} disabled={guardando} className="self-start">
        {guardando ? "Guardando..." : "Guardar datos del cliente"}
      </Button>
    </div>
  );
}
