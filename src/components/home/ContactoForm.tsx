"use client";

import { useState } from "react";
import { sileo } from "sileo";
import { Send, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function ContactoForm() {
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEstado("enviando");

    const form = e.currentTarget;
    const data = {
      nombre: (form.elements.namedItem("nombre") as HTMLInputElement).value,
      email: (form.elements.namedItem("email") as HTMLInputElement).value,
      telefono: (form.elements.namedItem("telefono") as HTMLInputElement).value,
      mensaje: (form.elements.namedItem("mensaje") as HTMLTextAreaElement).value,
    };

    try {
      const res = await fetch("/api/contacto", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Error");
      setEstado("ok");
      form.reset();
      sileo.success({
        title: "Mensaje enviado",
        description: "Te responderemos en menos de 24 horas.",
      });
    } catch {
      setEstado("error");
      sileo.error({
        title: "No pudimos enviar tu mensaje",
        description: "Por favor intenta nuevamente en unos minutos.",
      });
    }
  }

  if (estado === "ok") {
    return (
      <div className="p-6 rounded-xl bg-card border border-border text-center">
        <CircleCheck className="h-8 w-8 mx-auto mb-3 text-success" />
        <p className="font-semibold text-foreground">Mensaje enviado</p>
        <p className="text-sm text-muted-foreground mt-1">
          Te responderemos en menos de 24 horas.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="nombre">Nombre completo</Label>
        <Input id="nombre" name="nombre" required placeholder="Tu nombre" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            placeholder="correo@ejemplo.cl"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="telefono">Teléfono</Label>
          <Input
            id="telefono"
            name="telefono"
            type="tel"
            placeholder="+56 9 1234 5678"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="mensaje">Mensaje</Label>
        <Textarea
          id="mensaje"
          name="mensaje"
          required
          rows={5}
          placeholder="Cuéntanos sobre tu evento..."
        />
      </div>

      {estado === "error" && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          Hubo un error al enviar el mensaje. Por favor intenta nuevamente.
        </p>
      )}

      <Button
        type="submit"
        disabled={estado === "enviando"}
        className="w-full gap-2 rounded-full"
      >
        <Send className="h-4 w-4" />
        {estado === "enviando" ? "Enviando..." : "Enviar mensaje"}
      </Button>
    </form>
  );
}
