"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

export default function PropuestaDecisionButtons({ token }: { token: string }) {
  const router = useRouter();
  const [mostrarMotivo, setMostrarMotivo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function decidir(decision: "aprobar" | "rechazar") {
    setEnviando(true);
    try {
      const res = await fetch(`/api/propuestas/${token}/decidir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, motivo: motivo || undefined }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        sileo.error({ title: data.error ?? "No se pudo registrar tu decisión" });
        setEnviando(false);
        return;
      }

      sileo.success({
        title: decision === "aprobar" ? "¡Cotización aprobada!" : "Cotización rechazada",
      });
      router.refresh();
    } catch {
      sileo.error({ title: "No se pudo registrar tu decisión, intenta nuevamente" });
      setEnviando(false);
    }
  }

  return (
    <Card>
      <CardContent className="py-6 flex flex-col gap-4">
        {!mostrarMotivo ? (
          <div className="flex gap-3">
            <Button
              onClick={() => decidir("aprobar")}
              disabled={enviando}
              className="flex-1 gap-2"
            >
              <Check className="h-4 w-4" />
              Aprobar cotización
            </Button>
            <Button
              variant="outline"
              onClick={() => setMostrarMotivo(true)}
              disabled={enviando}
              className="flex-1 gap-2"
            >
              <X className="h-4 w-4" />
              Rechazar
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Textarea
              rows={3}
              placeholder="¿Nos cuentas por qué? (opcional)"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              autoFocus
            />
            <div className="flex gap-3">
              <Button
                variant="ghost"
                onClick={() => setMostrarMotivo(false)}
                disabled={enviando}
                className="flex-1"
              >
                Volver
              </Button>
              <Button
                variant="destructive"
                onClick={() => decidir("rechazar")}
                disabled={enviando}
                className="flex-1"
              >
                {enviando ? "Enviando..." : "Confirmar rechazo"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
