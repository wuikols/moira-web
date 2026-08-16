"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound } from "lucide-react";
import Logo from "@/components/layout/Logo";

export default function RestablecerContrasenaPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.updateUser({ password });

    if (error) {
      setError("No pudimos actualizar tu contraseña. El enlace puede haber expirado.");
    } else {
      if (data.user) {
        await supabase
          .from("usuarios_crm")
          .update({ debe_cambiar_password: false })
          .eq("id", data.user.id);
      }
      setDone(true);
      setTimeout(() => router.push("/admin/login"), 2500);
    }

    setLoading(false);
  }

  return (
    <div className="relative min-h-[100dvh] flex items-center justify-center p-4 overflow-hidden">
      <Image
        src="/images/nosotros-equipo-v2.png"
        alt=""
        aria-hidden
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-background/88" />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-8">
          <Logo priority className="h-20 mb-3" />
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase mt-2">
            Panel de Administración
          </p>
        </div>

        <div className="glass-panel rounded-xl p-8">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 mb-6 mx-auto">
            <KeyRound className="h-5 w-5 text-primary" />
          </div>

          <h1 className="font-heading text-xl text-foreground text-center mb-6">
            Nueva contraseña
          </h1>

          {done ? (
            <p className="text-sm text-muted-foreground text-center leading-relaxed">
              Tu contraseña fue actualizada. Redirigiendo al inicio de sesión...
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="password">Nueva contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="confirm-password">Confirmar contraseña</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full mt-2" disabled={loading}>
                {loading ? "Guardando..." : "Guardar contraseña"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
