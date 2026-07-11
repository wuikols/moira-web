"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isValidRutCL, formatCelularCL } from "@/lib/utils";
import GoogleAddressAutocomplete from "@/components/GoogleAddressAutocomplete";

export default function ContratoRutForm({
  token,
  rutInicial,
  nombreInicial,
  direccionInicial,
  telefonoInicial,
}: {
  token: string;
  rutInicial?: string;
  nombreInicial?: string;
  direccionInicial?: string;
  telefonoInicial?: string;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    rut: rutInicial ?? "",
    nombre: nombreInicial?.toUpperCase() ?? "",
    direccion: direccionInicial?.toUpperCase() ?? "",
    telefono: telefonoInicial?.toUpperCase() ?? "",
    representante: "",
  });
  const [enviando, setEnviando] = useState(false);
  const [nombreSugerido, setNombreSugerido] = useState(false);
  const [buscandoNombre, setBuscandoNombre] = useState(false);
  const lookupIdRef = useRef(0);

  // Autoformato del RUT al escribir
  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/[^0-9Kk]/g, "");
    if (raw.length > 1) {
      const dv = raw.slice(-1);
      let num = raw.slice(0, -1);
      num = num.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      raw = `${num}-${dv}`.toUpperCase();
    }
    setFormData((prev) => ({ ...prev, rut: raw }));
  };

  // El rutificador tarda ~15-35s de punta a punta (scraping con proxy,
  // medido en producción) — muy lento para una sola llamada síncrona, así
  // que el servidor solo inicia el run y este polling revisa el resultado
  // cada 3s hasta por ~45s. `lookupIdRef` invalida un polling viejo si el
  // cliente vuelve a salir del campo RUT antes de que termine el anterior.
  async function handleRutBlur() {
    if (!isValidRutCL(formData.rut) || formData.nombre.trim() !== "") return;

    const lookupId = ++lookupIdRef.current;
    setBuscandoNombre(true);
    try {
      const res = await fetch(`/api/contrato/${token}/nombre-sugerido`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rut: formData.rut }),
      });
      const data = await res.json().catch(() => ({}));
      const runId = data?.runId as string | null | undefined;
      if (!runId) {
        if (lookupIdRef.current === lookupId) setBuscandoNombre(false);
        return;
      }

      for (let intento = 0; intento < 15; intento++) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        if (lookupIdRef.current !== lookupId) return; // se canceló, empezó otro lookup

        const resEstado = await fetch(`/api/contrato/${token}/nombre-sugerido?runId=${runId}`);
        const estado = await resEstado.json().catch(() => ({}));
        if (lookupIdRef.current !== lookupId) return;

        if (estado?.estado === "pendiente") continue;

        if (estado?.nombre) {
          setFormData((prev) => (prev.nombre.trim() === "" ? { ...prev, nombre: String(estado.nombre).toUpperCase() } : prev));
          setNombreSugerido(true);
        }
        setBuscandoNombre(false);
        return;
      }
      setBuscandoNombre(false); // se agotaron los intentos, sin sugerencia
    } catch {
      // sin sugerencia, el cliente escribe a mano — no es un error visible
      if (lookupIdRef.current === lookupId) setBuscandoNombre(false);
    }
  }

  const rutValido = formData.rut.trim().length > 0 && isValidRutCL(formData.rut);
  const formValido = rutValido && formData.nombre.trim() !== "" && formData.direccion.trim() !== "" && formData.telefono.trim() !== "";

  async function handleContinuar() {
    if (!formValido) {
      sileo.error({ title: "Por favor, completa todos los campos obligatorios correctamente." });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch(`/api/contrato/${token}/rut`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          rut: formData.rut,
          nombre: formData.nombre,
          direccion: formData.direccion,
          telefono: formData.telefono,
          representante: formData.representante 
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo continuar" });
        setEnviando(false);
        return;
      }

      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo continuar, intenta nuevamente" });
      setEnviando(false);
    }
  }

  return (
    <Card className="w-full max-w-lg mx-auto">
      <CardHeader>
        <CardTitle className="text-xl">Datos para tu Contrato</CardTitle>
        <p className="text-sm text-muted-foreground">
          Por favor, completa los siguientes datos para poder generar tu contrato formal de servicios.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nombre">Nombre Completo o Razón Social *</Label>
          <Input
            id="nombre"
            placeholder="Ej. Juan Pérez o Productora Spa"
            value={formData.nombre}
            onChange={(e) => {
              lookupIdRef.current++; // cancela cualquier búsqueda en curso
              setBuscandoNombre(false);
              setNombreSugerido(false);
              setFormData(prev => ({ ...prev, nombre: e.target.value.toUpperCase() }));
            }}
          />
          {buscandoNombre && (
            <span className="text-xs text-muted-foreground">Buscando tu nombre por RUT…</span>
          )}
          {nombreSugerido && (
            <span className="text-xs text-muted-foreground">
              Sugerido automáticamente — puedes corregirlo si no es exacto.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rut">RUT *</Label>
          <Input
            id="rut"
            placeholder="12.345.678-9"
            value={formData.rut}
            onChange={handleRutChange}
            onBlur={handleRutBlur}
          />
          {formData.rut.length > 3 && !isValidRutCL(formData.rut) && (
            <span className="text-xs text-destructive">El RUT ingresado no es válido.</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="direccion">Dirección *</Label>
          <GoogleAddressAutocomplete
            id="direccion"
            placeholder="Av. Providencia 1234, Santiago"
            value={formData.direccion}
            onChange={(direccion) => setFormData(prev => ({ ...prev, direccion }))}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telefono">Teléfono de contacto *</Label>
          <Input
            id="telefono"
            placeholder="+56 9 1234 5678"
            value={formData.telefono}
            onChange={(e) => setFormData(prev => ({ ...prev, telefono: formatCelularCL(e.target.value) }))}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="representante">Representante Legal (Opcional)</Label>
          <Input
            id="representante"
            placeholder="Nombre del representante legal (si aplica)"
            value={formData.representante}
            onChange={(e) => setFormData(prev => ({ ...prev, representante: e.target.value.toUpperCase() }))}
          />
          <span className="text-xs text-muted-foreground">Solo si eres empresa y el contrato lo firma un representante.</span>
        </div>

        <Button className="mt-4" onClick={handleContinuar} disabled={enviando || !formValido}>
          {enviando ? "Guardando y Generando..." : "Generar Contrato"}
        </Button>
      </CardContent>
    </Card>
  );
}
