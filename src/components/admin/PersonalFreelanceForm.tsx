"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import SelectorUbicacionChile from "./SelectorUbicacionChile";
import { formatTelefonoCL, isValidTelefonoCL, isValidEmail, formatRutMientrasEscribe, isValidRutCL } from "@/lib/utils";
import type { PersonalFreelance } from "@/types";

export default function PersonalFreelanceForm({
  freelancer,
}: {
  freelancer?: PersonalFreelance;
}) {
  const router = useRouter();
  const esEdicion = !!freelancer;

  const [nombre, setNombre] = useState(freelancer?.nombre ?? "");
  const [rut, setRut] = useState(freelancer?.rut ?? "");
  const [especialidad, setEspecialidad] = useState(freelancer?.especialidad ?? "");
  const [email, setEmail] = useState(freelancer?.email ?? "");
  const [telefono, setTelefono] = useState(freelancer?.telefono ?? "");
  const [direccion, setDireccion] = useState(freelancer?.direccion ?? "");
  const [comuna, setComuna] = useState(freelancer?.comuna ?? "");
  const [tarifaReferencia, setTarifaReferencia] = useState(
    freelancer?.tarifa_referencia ? String(freelancer.tarifa_referencia) : ""
  );
  const [portfolioUrl, setPortfolioUrl] = useState(freelancer?.portfolio_url ?? "");
  const [banco, setBanco] = useState(freelancer?.banco ?? "");
  const [tipoCuenta, setTipoCuenta] = useState(freelancer?.tipo_cuenta ?? "");
  const [numeroCuenta, setNumeroCuenta] = useState(freelancer?.numero_cuenta ?? "");
  const [notas, setNotas] = useState(freelancer?.notas ?? "");
  const [guardando, setGuardando] = useState(false);
  const [rutTouched, setRutTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [telefonoTouched, setTelefonoTouched] = useState(false);

  const rutValido = !rut || isValidRutCL(rut);
  const emailValido = !email || isValidEmail(email);
  const telefonoValido = !telefono || isValidTelefonoCL(telefono);

  async function handleGuardar() {
    if (!nombre.trim() || !especialidad.trim()) {
      sileo.error({ title: "Nombre y especialidad son obligatorios" });
      return;
    }
    if (!rutValido) {
      sileo.error({ title: "El RUT ingresado no es válido" });
      return;
    }
    if (!emailValido) {
      sileo.error({ title: "El email ingresado no es válido" });
      return;
    }
    if (!telefonoValido) {
      sileo.error({ title: "El teléfono ingresado no es válido" });
      return;
    }

    setGuardando(true);
    try {
      const body = {
        nombre,
        rut: rut || undefined,
        especialidad,
        email: email || undefined,
        telefono: telefono || undefined,
        direccion: direccion || undefined,
        comuna: comuna || undefined,
        tarifa_referencia: tarifaReferencia ? Number(tarifaReferencia) : undefined,
        portfolio_url: portfolioUrl || undefined,
        banco: banco || undefined,
        tipo_cuenta: tipoCuenta || undefined,
        numero_cuenta: numeroCuenta || undefined,
        notas: notas || undefined,
      };

      const res = await fetch(
        esEdicion ? `/api/admin/personal/${freelancer.id}` : "/api/admin/personal",
        {
          method: esEdicion ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al guardar");

      sileo.success({ title: esEdicion ? "Freelancer actualizado" : "Freelancer creado" });

      if (esEdicion) {
        router.refresh();
      } else {
        router.push(`/admin/personal/${data.id}`);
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
        {esEdicion ? "Editar freelancer" : "Nuevo freelancer"}
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nombre">Nombre</Label>
          <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="especialidad">Especialidad</Label>
          <Input
            id="especialidad"
            placeholder="Ej: Garzón, DJ, Fotógrafo, Decorador"
            value={especialidad}
            onChange={(e) => setEspecialidad(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rut">RUT</Label>
          <Input
            id="rut"
            placeholder="12.345.678-9"
            value={rut}
            onChange={(e) => setRut(formatRutMientrasEscribe(e.target.value))}
            onBlur={() => setRutTouched(true)}
            aria-invalid={rutTouched && !rutValido}
          />
          {rutTouched && !rutValido && (
            <span className="text-xs text-destructive">El RUT ingresado no es válido.</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telefono">Teléfono</Label>
          <Input
            id="telefono"
            type="tel"
            placeholder="+56 9 1234 5678"
            value={telefono}
            onChange={(e) => setTelefono(formatTelefonoCL(e.target.value))}
            onBlur={() => setTelefonoTouched(true)}
            aria-invalid={telefonoTouched && !telefonoValido}
          />
          {telefonoTouched && !telefonoValido && (
            <span className="text-xs text-destructive">Ingresa un teléfono chileno completo, ej: +56 9 1234 5678.</span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setEmailTouched(true)}
          aria-invalid={emailTouched && !emailValido}
        />
        {emailTouched && !emailValido && (
          <span className="text-xs text-destructive">Ingresa un correo válido, con @ y dominio.</span>
        )}
      </div>

      <SelectorUbicacionChile comuna={comuna} onChange={setComuna} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="direccion">Dirección</Label>
        <Input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tarifa">Tarifa de referencia (CLP)</Label>
          <Input
            id="tarifa"
            type="number"
            min={0}
            value={tarifaReferencia}
            onChange={(e) => setTarifaReferencia(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="portfolio">Portfolio / Instagram</Label>
          <Input
            id="portfolio"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            placeholder="https://instagram.com/..."
          />
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <p className="text-sm font-medium text-foreground mb-3">Datos para pago</p>
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="banco">Banco</Label>
            <Input id="banco" value={banco} onChange={(e) => setBanco(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tipo_cuenta">Tipo de cuenta</Label>
            <Input
              id="tipo_cuenta"
              placeholder="Ej: Cuenta RUT, Corriente"
              value={tipoCuenta}
              onChange={(e) => setTipoCuenta(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="numero_cuenta">N° de cuenta</Label>
            <Input
              id="numero_cuenta"
              value={numeroCuenta}
              onChange={(e) => setNumeroCuenta(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notas">Notas</Label>
        <Textarea id="notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>

      <Button onClick={handleGuardar} disabled={guardando} className="w-full">
        {guardando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Crear freelancer"}
      </Button>
    </div>
  );
}
