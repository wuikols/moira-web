"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Plus, Trash2 } from "lucide-react";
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
import SelectorUbicacionChile from "./SelectorUbicacionChile";
import { BANCOS_CHILE, TIPOS_CUENTA_CHILE } from "@/config/bancos-chile";
import { formatTelefonoCL, isValidTelefonoCL, isValidEmail, formatRutMientrasEscribe, isValidRutCL } from "@/lib/utils";
import { PROVEEDOR_TIPOS, PROVEEDOR_TIPO_LABEL, type Proveedor, type ProveedorTipo } from "@/types";

export default function ProveedorForm({
  proveedor,
  mostrarBancario,
}: {
  proveedor?: Proveedor;
  /** Si quien edita tiene permiso proveedores_bancarios (edit) — si no, la sección ni se renderiza. */
  mostrarBancario: boolean;
}) {
  const router = useRouter();
  const esEdicion = !!proveedor;

  const [nombre, setNombre] = useState(proveedor?.nombre ?? "");
  const [rut, setRut] = useState(proveedor?.rut ?? "");
  const [tipo, setTipo] = useState<ProveedorTipo | "">(proveedor?.tipo ?? "");
  const [rubro, setRubro] = useState(proveedor?.rubro ?? "");
  const [contactoNombre, setContactoNombre] = useState(proveedor?.contacto_nombre ?? "");
  const [email, setEmail] = useState(proveedor?.email ?? "");
  const [telefonos, setTelefonos] = useState<string[]>(
    proveedor?.telefonos?.length ? proveedor.telefonos : [""]
  );
  const [sitioWeb, setSitioWeb] = useState(proveedor?.sitio_web ?? "");
  const [direccion, setDireccion] = useState(proveedor?.direccion ?? "");
  const [comuna, setComuna] = useState(proveedor?.comuna ?? "");
  const [notas, setNotas] = useState(proveedor?.notas ?? "");
  const [banco, setBanco] = useState(proveedor?.banco ?? "");
  const [tipoCuenta, setTipoCuenta] = useState(proveedor?.tipo_cuenta ?? "");
  const [numeroCuenta, setNumeroCuenta] = useState(proveedor?.numero_cuenta ?? "");
  const [emailPago, setEmailPago] = useState(proveedor?.email_confirmacion_pago ?? "");
  const [guardando, setGuardando] = useState(false);
  const [rutTouched, setRutTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);

  const rutValido = !rut || isValidRutCL(rut);
  const emailValido = !email || isValidEmail(email);
  const telefonosValidos = telefonos.every((t) => !t || isValidTelefonoCL(t));

  function agregarTelefono() {
    setTelefonos((prev) => [...prev, ""]);
  }

  function quitarTelefono(idx: number) {
    setTelefonos((prev) => prev.filter((_, i) => i !== idx));
  }

  function actualizarTelefono(idx: number, valor: string) {
    setTelefonos((prev) => prev.map((t, i) => (i === idx ? valor : t)));
  }

  async function handleGuardar() {
    if (!nombre.trim()) {
      sileo.error({ title: "El nombre es obligatorio" });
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
    if (!telefonosValidos) {
      sileo.error({ title: "Hay un teléfono ingresado que no es válido" });
      return;
    }

    setGuardando(true);
    try {
      const body = {
        nombre,
        rut: rut || undefined,
        tipo: tipo || undefined,
        // Rubro (texto libre) solo tiene sentido para "Otros" — para el resto
        // el tipo ya es la categoría.
        rubro: tipo === "otros" ? rubro || undefined : undefined,
        contacto_nombre: contactoNombre || undefined,
        email: email || undefined,
        telefonos: telefonos.map((t) => t.trim()).filter(Boolean),
        sitio_web: sitioWeb || undefined,
        direccion: direccion || undefined,
        comuna: comuna || undefined,
        notas: notas || undefined,
        ...(mostrarBancario && {
          banco: banco || undefined,
          tipo_cuenta: tipoCuenta || undefined,
          numero_cuenta: numeroCuenta || undefined,
          email_confirmacion_pago: emailPago || undefined,
        }),
      };

      const res = await fetch(
        esEdicion ? `/api/admin/proveedores/${proveedor.id}` : "/api/admin/proveedores",
        {
          method: esEdicion ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al guardar");

      sileo.success({ title: esEdicion ? "Proveedor actualizado" : "Proveedor creado" });

      if (esEdicion) {
        router.refresh();
      } else {
        router.push(`/admin/proveedores/${data.id}`);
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
        {esEdicion ? "Editar proveedor" : "Nuevo proveedor"}
      </h2>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="nombre">Nombre / razón social</Label>
        <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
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
          <Label htmlFor="tipo">Tipo de proveedor</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as ProveedorTipo)}>
            <SelectTrigger id="tipo" className="w-full">
              <SelectValue placeholder="Selecciona un tipo" />
            </SelectTrigger>
            <SelectContent>
              {PROVEEDOR_TIPOS.map((t) => (
                <SelectItem key={t} value={t}>
                  {PROVEEDOR_TIPO_LABEL[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {tipo === "otros" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rubro">Rubro</Label>
          <Input
            id="rubro"
            placeholder="Ej: transporte de invitados, arriendo de vajilla..."
            value={rubro}
            onChange={(e) => setRubro(e.target.value)}
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contacto">Persona de contacto</Label>
          <Input
            id="contacto"
            value={contactoNombre}
            onChange={(e) => setContactoNombre(e.target.value)}
          />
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
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="sitio-web">Sitio web</Label>
        <Input
          id="sitio-web"
          type="url"
          placeholder="https://..."
          value={sitioWeb}
          onChange={(e) => setSitioWeb(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label>Teléfonos</Label>
          <Button type="button" variant="outline" size="sm" onClick={agregarTelefono} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>
        {telefonos.map((t, idx) => {
          const valido = !t || isValidTelefonoCL(t);
          return (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1 flex flex-col gap-1.5">
                <Input
                  type="tel"
                  placeholder="+56 9 1234 5678"
                  value={t}
                  onChange={(e) => actualizarTelefono(idx, formatTelefonoCL(e.target.value))}
                  aria-invalid={!valido}
                />
                {!valido && <span className="text-xs text-destructive">Teléfono inválido.</span>}
              </div>
              {telefonos.length > 1 && (
                <Button type="button" variant="ghost" size="icon" onClick={() => quitarTelefono(idx)} title="Quitar">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <SelectorUbicacionChile comuna={comuna} onChange={setComuna} />

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="direccion">Dirección</Label>
        <Input id="direccion" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
      </div>

      {mostrarBancario && (
        <div className="flex flex-col gap-3 border border-border rounded-lg p-3.5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Datos bancarios (solo Administrador y Finanzas)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="banco">Banco</Label>
              <Select value={banco} onValueChange={(v) => setBanco(v ?? "")}>
                <SelectTrigger id="banco" className="w-full">
                  <SelectValue placeholder="Selecciona un banco" />
                </SelectTrigger>
                <SelectContent>
                  {BANCOS_CHILE.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tipo_cuenta">Tipo de cuenta</Label>
              <Select value={tipoCuenta} onValueChange={(v) => setTipoCuenta(v ?? "")}>
                <SelectTrigger id="tipo_cuenta" className="w-full">
                  <SelectValue placeholder="Selecciona un tipo" />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_CUENTA_CHILE.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="numero_cuenta">N° de cuenta</Label>
              <Input id="numero_cuenta" value={numeroCuenta} onChange={(e) => setNumeroCuenta(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email_pago">Correo de confirmación de pago</Label>
              <Input
                id="email_pago"
                type="email"
                value={emailPago}
                onChange={(e) => setEmailPago(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notas">Notas</Label>
        <Textarea id="notas" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>

      <Button onClick={handleGuardar} disabled={guardando} className="w-full">
        {guardando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Crear proveedor"}
      </Button>
    </div>
  );
}
