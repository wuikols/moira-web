"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { sileo } from "sileo";
import { RotateCcw, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatRutMientrasEscribe, isValidRutCL, formatTelefonoCL, isValidTelefonoCL } from "@/lib/utils";
import { PALETAS, PALETA_DEFAULT_SLUG, getPaleta, esHexValido } from "@/config/paletas";
import { BANCOS_CHILE, TIPOS_CUENTA_CHILE } from "@/config/bancos-chile";
import SelectorUbicacionChile, { derivarUbicacion } from "./SelectorUbicacionChile";
import type { LogosSitio } from "@/lib/config-sitio";
import type { ConfiguracionSitio, RedesSociales, RepresentanteLegal, CuentaBancaria } from "@/types";

const REPRESENTANTE_VACIO: RepresentanteLegal = {
  nombre: "",
  rut: "",
  profesion: "",
  direccion: "",
  comuna: "",
  provincia: "",
  region: "",
};

const CUENTA_BANCARIA_VACIA: CuentaBancaria = {
  banco: "",
  tipoCuenta: "",
  numeroCuenta: "",
  emailTransferencias: "",
};

const REDES: { clave: keyof RedesSociales; label: string; placeholder: string }[] = [
  { clave: "instagram", label: "Instagram", placeholder: "https://instagram.com/tu-cuenta" },
  { clave: "facebook", label: "Facebook", placeholder: "https://facebook.com/tu-pagina" },
  { clave: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@tu-cuenta" },
  { clave: "youtube", label: "YouTube", placeholder: "https://youtube.com/@tu-canal" },
  { clave: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/tu-empresa" },
];

export default function ConfiguracionSitioManager({
  config,
  logos,
}: {
  config: ConfiguracionSitio;
  logos: LogosSitio;
}) {
  const router = useRouter();

  // Paleta
  const [preset, setPreset] = useState(config.paleta_preset);
  const [usarCustom, setUsarCustom] = useState(!!config.paleta_custom);
  const [custom, setCustom] = useState(
    config.paleta_custom ?? getPaleta(config.paleta_preset)?.claro ?? getPaleta(PALETA_DEFAULT_SLUG)!.claro
  );

  // Empresa
  const [nombreComercial, setNombreComercial] = useState(config.nombre_comercial);
  const [razonSocial, setRazonSocial] = useState(config.razon_social ?? "");
  const [rut, setRut] = useState(config.rut ?? "");
  const [rutTouched, setRutTouched] = useState(false);
  const rutValido = !rut || isValidRutCL(rut);
  const [direccion, setDireccion] = useState(config.direccion ?? "");
  const [comuna, setComuna] = useState(config.comuna ?? "");
  const [telefono, setTelefono] = useState(config.telefono ?? "");
  const [telefonoTouched, setTelefonoTouched] = useState(false);
  const telefonoValido = !telefono || isValidTelefonoCL(telefono);
  const [email, setEmail] = useState(config.email_contacto ?? "");

  // Redes
  const [redes, setRedes] = useState<RedesSociales>(config.redes_sociales ?? {});

  // Representantes legales
  const [representantes, setRepresentantes] = useState<RepresentanteLegal[]>(
    config.representantes_legales?.length ? config.representantes_legales : []
  );

  function agregarRepresentante() {
    setRepresentantes((prev) => [...prev, { ...REPRESENTANTE_VACIO }]);
  }

  function quitarRepresentante(idx: number) {
    setRepresentantes((prev) => prev.filter((_, i) => i !== idx));
  }

  function actualizarRepresentante(idx: number, campo: keyof RepresentanteLegal, valor: string) {
    setRepresentantes((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [campo]: valor } : r))
    );
  }

  function actualizarUbicacionRepresentante(idx: number, comuna: string) {
    const { region, provincia } = derivarUbicacion(comuna);
    setRepresentantes((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, comuna, provincia, region } : r))
    );
  }

  // Cuentas bancarias
  const [cuentasBancarias, setCuentasBancarias] = useState<CuentaBancaria[]>(
    config.cuentas_bancarias?.length ? config.cuentas_bancarias : []
  );

  function agregarCuentaBancaria() {
    setCuentasBancarias((prev) => [...prev, { ...CUENTA_BANCARIA_VACIA }]);
  }

  function quitarCuentaBancaria(idx: number) {
    setCuentasBancarias((prev) => prev.filter((_, i) => i !== idx));
  }

  function actualizarCuentaBancaria(idx: number, campo: keyof CuentaBancaria, valor: string) {
    setCuentasBancarias((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, [campo]: valor } : c))
    );
  }

  // Números de WhatsApp que reciben notificación de lead nuevo
  const [numerosWhatsapp, setNumerosWhatsapp] = useState<string[]>(
    config.whatsapp_numeros_notificacion?.length ? config.whatsapp_numeros_notificacion : [""]
  );

  function agregarNumeroWhatsapp() {
    setNumerosWhatsapp((prev) => [...prev, ""]);
  }

  function quitarNumeroWhatsapp(idx: number) {
    setNumerosWhatsapp((prev) => prev.filter((_, i) => i !== idx));
  }

  function actualizarNumeroWhatsapp(idx: number, valor: string) {
    setNumerosWhatsapp((prev) => prev.map((n, i) => (i === idx ? valor : n)));
  }

  // Logos
  const [logoClaro, setLogoClaro] = useState<File | null>(null);
  const [logoOscuro, setLogoOscuro] = useState<File | null>(null);
  const [subiendoLogo, setSubiendoLogo] = useState(false);

  const [guardando, setGuardando] = useState(false);

  async function handleGuardar() {
    if (usarCustom && (!esHexValido(custom.primary) || !esHexValido(custom.secondary) || !esHexValido(custom.accent))) {
      sileo.error({ title: "Los colores personalizados deben ser válidos (#RRGGBB)" });
      return;
    }
    if (!rutValido) {
      sileo.error({ title: "El RUT de la empresa no es válido" });
      return;
    }
    if (!telefonoValido) {
      sileo.error({ title: "El teléfono de la empresa no es válido" });
      return;
    }

    const representantesValidos = representantes.filter((r) => r.nombre.trim() && r.rut.trim());
    if (representantes.some((r) => (r.nombre.trim() || r.rut.trim()) && !(r.nombre.trim() && r.rut.trim()))) {
      sileo.error({ title: "Cada representante necesita al menos nombre y RUT" });
      return;
    }
    if (representantesValidos.some((r) => !isValidRutCL(r.rut))) {
      sileo.error({ title: "Alguno de los RUT de los representantes no es válido" });
      return;
    }

    const numerosWhatsappValidos = numerosWhatsapp.map((n) => n.trim()).filter(Boolean);
    if (numerosWhatsappValidos.some((n) => !isValidTelefonoCL(n))) {
      sileo.error({ title: "Alguno de los números de WhatsApp no es válido" });
      return;
    }

    const cuentasValidas = cuentasBancarias.filter(
      (c) => c.banco.trim() && c.tipoCuenta.trim() && c.numeroCuenta.trim()
    );
    if (
      cuentasBancarias.some(
        (c) =>
          (c.banco.trim() || c.tipoCuenta.trim() || c.numeroCuenta.trim()) &&
          !(c.banco.trim() && c.tipoCuenta.trim() && c.numeroCuenta.trim())
      )
    ) {
      sileo.error({ title: "Cada cuenta bancaria necesita banco, tipo de cuenta y número de cuenta" });
      return;
    }

    setGuardando(true);
    try {
      const res = await fetch("/api/admin/configuracion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paleta_preset: preset,
          paleta_custom: usarCustom ? custom : null,
          nombre_comercial: nombreComercial,
          razon_social: razonSocial || undefined,
          rut: rut || undefined,
          direccion,
          comuna,
          telefono,
          email_contacto: email,
          redes_sociales: redes,
          representantes_legales: representantesValidos,
          cuentas_bancarias: cuentasValidas,
          whatsapp_numeros_notificacion: numerosWhatsappValidos,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Error al guardar");

      sileo.success({ title: "Configuración guardada" });
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleSubirLogos() {
    if (!logoClaro || !logoOscuro) {
      sileo.error({ title: "Sube ambas versiones del logo" });
      return;
    }

    setSubiendoLogo(true);
    try {
      const formData = new FormData();
      formData.set("logo_claro", logoClaro);
      formData.set("logo_oscuro", logoOscuro);

      const res = await fetch("/api/admin/configuracion/logo", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudieron subir los logos");

      sileo.success({ title: "Logo actualizado" });
      setLogoClaro(null);
      setLogoOscuro(null);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo subir" });
    } finally {
      setSubiendoLogo(false);
    }
  }

  async function handleRestaurarLogo() {
    setSubiendoLogo(true);
    try {
      const res = await fetch("/api/admin/configuracion/logo", { method: "DELETE" });
      if (!res.ok) throw new Error("No se pudo restaurar");
      sileo.success({ title: "Logo original restaurado" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo restaurar el logo" });
    } finally {
      setSubiendoLogo(false);
    }
  }

  const paletaActiva = usarCustom ? custom : (getPaleta(preset)?.claro ?? custom);

  return (
    <div className="flex flex-col gap-6">
      {/* ============ LOGO ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-foreground">Logo</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Sube las 2 versiones (para fondo claro y oscuro) — útil para logos estacionales como
            navidad o fiestas patrias. Se aplica en el sitio y en los documentos.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-xs">Versión para fondo claro</Label>
            <div className="rounded-lg bg-[#F8F9FA] border border-border p-4 flex items-center justify-center h-24">
              {logos.claro ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logos.claro} alt="Logo fondo claro" className="max-h-16 w-auto" />
              ) : (
                <Image
                  src="/images/MoirasProducciones-logoLetraNegra.svg"
                  alt="Logo original"
                  width={1460}
                  height={639}
                  className="max-h-16 w-auto"
                />
              )}
            </div>
            <Input
              key={logoClaro ? "claro-si" : "claro-no"}
              type="file"
              accept=".png,.svg,.webp,.jpg,.jpeg"
              onChange={(e) => setLogoClaro(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-xs">Versión para fondo oscuro</Label>
            <div className="rounded-lg bg-[#0B0B0D] border border-border p-4 flex items-center justify-center h-24">
              {logos.oscuro ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logos.oscuro} alt="Logo fondo oscuro" className="max-h-16 w-auto" />
              ) : (
                <Image
                  src="/images/MoirasProducciones-logoLetraBlanca.svg"
                  alt="Logo original"
                  width={1460}
                  height={639}
                  className="max-h-16 w-auto"
                />
              )}
            </div>
            <Input
              key={logoOscuro ? "oscuro-si" : "oscuro-no"}
              type="file"
              accept=".png,.svg,.webp,.jpg,.jpeg"
              onChange={(e) => setLogoOscuro(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={handleSubirLogos} disabled={subiendoLogo} size="sm">
            {subiendoLogo ? "Subiendo..." : "Subir logos nuevos"}
          </Button>
          {(logos.claro || logos.oscuro) && (
            <Button
              onClick={handleRestaurarLogo}
              disabled={subiendoLogo}
              size="sm"
              variant="outline"
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar original
            </Button>
          )}
        </div>
      </section>

      {/* ============ PALETA ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-foreground">Paleta de colores</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cambia los colores de acento del sitio público. Los fondos y textos se mantienen — los
            contrastes se corrigen solos, ninguna combinación puede dejar el sitio ilegible.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {PALETAS.map((p) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => {
                setPreset(p.slug);
                setUsarCustom(false);
                setCustom(p.claro);
              }}
              className={cn(
                "rounded-lg border p-3 text-left transition-colors",
                preset === p.slug && !usarCustom
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-border hover:border-muted-foreground/40"
              )}
            >
              <div className="flex gap-1.5 mb-2">
                <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.claro.primary }} />
                <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.claro.secondary }} />
                <span className="h-5 w-5 rounded-full" style={{ backgroundColor: p.claro.accent }} />
              </div>
              <p className="text-xs font-medium text-foreground">{p.nombre}</p>
              <p className="text-[10px] text-muted-foreground line-clamp-2">{p.descripcion}</p>
            </button>
          ))}
        </div>

        <div className="border-t border-border pt-4 flex flex-col gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={usarCustom}
              onChange={(e) => setUsarCustom(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            Ajuste fino: definir mis propios colores
          </label>

          {usarCustom && (
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ["primary", "Primario"],
                  ["secondary", "Secundario"],
                  ["accent", "Acento"],
                ] as const
              ).map(([clave, label]) => (
                <div key={clave} className="flex flex-col gap-1.5">
                  <Label className="text-xs">{label}</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={esHexValido(custom[clave]) ? custom[clave] : "#FF6A00"}
                      onChange={(e) => setCustom((prev) => ({ ...prev, [clave]: e.target.value }))}
                      className="h-9 w-9 rounded cursor-pointer border border-border bg-transparent"
                    />
                    <Input
                      value={custom[clave]}
                      onChange={(e) => setCustom((prev) => ({ ...prev, [clave]: e.target.value }))}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Preview en vivo */}
          <div className="rounded-lg border border-border p-4 flex items-center gap-3 flex-wrap">
            <span className="text-xs text-muted-foreground">Vista previa:</span>
            <span
              className="px-4 py-1.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: paletaActiva.primary, color: "#fff" }}
            >
              Botón primario
            </span>
            <span
              className="px-4 py-1.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: paletaActiva.secondary, color: "#1F1F23" }}
            >
              Secundario
            </span>
            <span className="text-sm font-semibold" style={{ color: paletaActiva.accent }}>
              Texto de acento
            </span>
          </div>
        </div>
      </section>

      {/* ============ EMPRESA ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-foreground">Datos de la empresa</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Aparecen en el pie del sitio y en los documentos legales (contratos, órdenes de compra).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nombre-comercial">Nombre comercial</Label>
            <Input
              id="nombre-comercial"
              value={nombreComercial}
              onChange={(e) => setNombreComercial(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="razon-social">Razón social</Label>
            <Input id="razon-social" value={razonSocial} onChange={(e) => setRazonSocial(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rut-empresa">RUT</Label>
            <Input
              id="rut-empresa"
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
            <Label htmlFor="telefono-empresa">Teléfono</Label>
            <Input
              id="telefono-empresa"
              value={telefono}
              onChange={(e) => setTelefono(formatTelefonoCL(e.target.value))}
              onBlur={() => setTelefonoTouched(true)}
              aria-invalid={telefonoTouched && !telefonoValido}
            />
            {telefonoTouched && !telefonoValido && (
              <span className="text-xs text-destructive">El teléfono ingresado no es válido.</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email-empresa">Email de contacto</Label>
            <Input
              id="email-empresa"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="direccion-empresa">Dirección</Label>
            <Input id="direccion-empresa" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
          </div>
        </div>

        <SelectorUbicacionChile comuna={comuna} onChange={setComuna} />
      </section>

      {/* ============ REPRESENTANTES LEGALES ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Representante(s) legal(es)</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Aparecen en la cláusula de comparecencia del Contrato (&quot;representada legalmente por...&quot;).
              Puedes agregar más de uno si la empresa tiene varios.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={agregarRepresentante} className="gap-1.5 shrink-0">
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>

        {representantes.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Sin representantes cargados aún — el Contrato usará un texto genérico hasta que agregues uno.
          </p>
        )}

        <div className="flex flex-col gap-4">
          {representantes.map((rep, idx) => (
            <div key={idx} className="rounded-lg border border-border p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Representante {idx + 1}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => quitarRepresentante(idx)}
                  title="Quitar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Nombre completo</Label>
                  <Input
                    value={rep.nombre}
                    onChange={(e) => actualizarRepresentante(idx, "nombre", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>RUT</Label>
                  <Input
                    placeholder="12.345.678-9"
                    value={rep.rut}
                    onChange={(e) => actualizarRepresentante(idx, "rut", formatRutMientrasEscribe(e.target.value))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Profesión</Label>
                  <Input
                    value={rep.profesion ?? ""}
                    onChange={(e) => actualizarRepresentante(idx, "profesion", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Dirección completa</Label>
                  <Input
                    value={rep.direccion ?? ""}
                    onChange={(e) => actualizarRepresentante(idx, "direccion", e.target.value)}
                  />
                </div>
              </div>

              <SelectorUbicacionChile
                key={idx}
                comuna={rep.comuna ?? ""}
                onChange={(comuna) => actualizarUbicacionRepresentante(idx, comuna)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ============ NOTIFICACIONES WHATSAPP ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Notificaciones de WhatsApp</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Números del equipo que reciben un WhatsApp automático cuando llega un lead nuevo
              desde el cotizador. Requiere que la plantilla &quot;notificacion_lead_nuevo&quot;
              esté aprobada en Meta Business Manager.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={agregarNumeroWhatsapp} className="gap-1.5 shrink-0">
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>

        <div className="flex flex-col gap-3">
          {numerosWhatsapp.map((numero, idx) => {
            const valido = !numero || isValidTelefonoCL(numero);
            return (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1 flex flex-col gap-1.5">
                  <Input
                    placeholder="+56 9 1234 5678"
                    value={numero}
                    onChange={(e) => actualizarNumeroWhatsapp(idx, formatTelefonoCL(e.target.value))}
                    aria-invalid={!valido}
                  />
                  {!valido && (
                    <span className="text-xs text-destructive">Teléfono inválido.</span>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => quitarNumeroWhatsapp(idx)}
                  title="Quitar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* ============ CUENTAS BANCARIAS ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Cuenta(s) bancaria(s)</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Aparecen en la cláusula de medios de pago del Contrato. Puedes agregar más de una.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={agregarCuentaBancaria} className="gap-1.5 shrink-0">
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>

        {cuentasBancarias.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Sin cuentas cargadas aún — el Contrato no indicará dónde transferir hasta que agregues una.
          </p>
        )}

        <div className="flex flex-col gap-4">
          {cuentasBancarias.map((cuenta, idx) => (
            <div key={idx} className="rounded-lg border border-border p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Cuenta {idx + 1}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => quitarCuentaBancaria(idx)}
                  title="Quitar"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Banco</Label>
                  <Select
                    value={cuenta.banco}
                    onValueChange={(v) => actualizarCuentaBancaria(idx, "banco", v ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona un banco">
                        {(v: string) => v || "Selecciona un banco"}
                      </SelectValue>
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
                  <Label>Tipo de cuenta</Label>
                  <Select
                    value={cuenta.tipoCuenta}
                    onValueChange={(v) => actualizarCuentaBancaria(idx, "tipoCuenta", v ?? "")}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Selecciona un tipo">
                        {(v: string) => v || "Selecciona un tipo"}
                      </SelectValue>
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
                <div className="flex flex-col gap-1.5">
                  <Label>Número de cuenta</Label>
                  <Input
                    value={cuenta.numeroCuenta}
                    onChange={(e) => actualizarCuentaBancaria(idx, "numeroCuenta", e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Email para confirmar transferencias</Label>
                  <Input
                    type="email"
                    value={cuenta.emailTransferencias ?? ""}
                    onChange={(e) => actualizarCuentaBancaria(idx, "emailTransferencias", e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ REDES ============ */}
      <section className="bg-card rounded-xl border border-border p-5 flex flex-col gap-4">
        <div>
          <h2 className="font-semibold text-foreground">Redes sociales</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Las que tengan link aparecen en el pie del sitio; las vacías se ocultan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {REDES.map(({ clave, label, placeholder }) => (
            <div key={clave} className="flex flex-col gap-1.5">
              <Label htmlFor={`red-${clave}`}>{label}</Label>
              <Input
                id={`red-${clave}`}
                placeholder={placeholder}
                value={redes[clave] ?? ""}
                onChange={(e) => setRedes((prev) => ({ ...prev, [clave]: e.target.value }))}
              />
            </div>
          ))}
        </div>
      </section>

      <Button onClick={handleGuardar} disabled={guardando} className="w-full">
        {guardando ? "Guardando..." : "Guardar cambios"}
      </Button>
    </div>
  );
}
