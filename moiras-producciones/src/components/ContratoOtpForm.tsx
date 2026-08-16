"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ContratoOtpForm({ token }: { token: string }) {
  const router = useRouter();
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function pedirCodigo() {
    setEnviando(true);
    try {
      const res = await fetch(`/api/contrato/${token}/otp/enviar`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo enviar el código" });
        setEnviando(false);
        return;
      }
      sileo.success({ title: "Te enviamos un código a tu correo" });
      setCodigoEnviado(true);
    } catch {
      sileo.error({ title: "No se pudo enviar el código, intenta nuevamente" });
    } finally {
      setEnviando(false);
    }
  }

  async function firmar() {
    if (codigo.trim().length !== 6) {
      sileo.error({ title: "El código debe tener 6 dígitos" });
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch(`/api/contrato/${token}/otp/verificar-y-firmar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo firmar el contrato" });
        setEnviando(false);
        return;
      }
      sileo.success({ title: "¡Contrato firmado!" });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo firmar, intenta nuevamente" });
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Firma electrónica</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!codigoEnviado ? (
          <>
            <p className="text-sm text-muted-foreground">
              Te enviaremos un código de un solo uso a tu correo para verificar tu identidad y
              firmar el contrato.
            </p>
            <Button onClick={pedirCodigo} disabled={enviando}>
              {enviando ? "Enviando..." : "Recibir código por correo"}
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Ingresa el código de 6 dígitos que te enviamos por correo.
            </p>
            <Input
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              className="text-center text-lg tracking-[0.4em]"
              autoFocus
            />
            <Button onClick={firmar} disabled={enviando || codigo.length !== 6}>
              {enviando ? "Firmando..." : "Firmar contrato"}
            </Button>
            <button
              type="button"
              onClick={pedirCodigo}
              disabled={enviando}
              className="text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              ¿No llegó? Reenviar código
            </button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
