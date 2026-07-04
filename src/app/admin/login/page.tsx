"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { loginConUsername, recuperarPasswordPorUsername } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";
import Logo from "@/components/layout/Logo";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "recover">("login");
  const [recoverSent, setRecoverSent] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await loginConUsername(username, password);

    if (error) {
      setError(error);
    } else {
      router.push("/admin/cotizaciones");
      router.refresh();
    }

    setLoading(false);
  }

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    await recuperarPasswordPorUsername(username, window.location.origin);
    setRecoverSent(true);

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
        {/* Logo */}
        <div className="flex flex-col items-center text-center mb-8">
          <Logo priority className="h-20 mb-3" />
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase mt-2">
            Panel de Administración
          </p>
        </div>

        <div className="glass-panel rounded-xl p-8">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 mb-6 mx-auto">
            <Lock className="h-5 w-5 text-primary" />
          </div>

          {mode === "login" ? (
            <>
              <h1 className="font-heading text-xl text-foreground text-center mb-6">
                Iniciar sesión
              </h1>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="username">Usuario</Label>
                  <Input
                    id="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="tu.usuario"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Contraseña</Label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("recover");
                        setError(null);
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <PasswordInput
                    id="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  className="w-full mt-2 transition-all duration-300 hover:shadow-[0_0_22px_-4px_var(--color-primary)] hover:-translate-y-0.5"
                  disabled={loading}
                >
                  {loading ? "Ingresando..." : "Ingresar"}
                </Button>
              </form>
            </>
          ) : (
            <>
              <h1 className="font-heading text-xl text-foreground text-center mb-2">
                Recuperar contraseña
              </h1>

              {recoverSent ? (
                <p className="text-sm text-muted-foreground text-center leading-relaxed">
                  Si el usuario existe y está activo, enviamos un enlace al
                  correo asociado para restablecer la contraseña. Revisa la
                  bandeja de entrada.
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground text-center mb-6 leading-relaxed">
                    Ingresa tu usuario y enviaremos un enlace al correo
                    asociado para restablecer tu contraseña.
                  </p>
                  <form onSubmit={handleRecover} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <Label htmlFor="recover-username">Usuario</Label>
                      <Input
                        id="recover-username"
                        type="text"
                        autoComplete="username"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="tu.usuario"
                      />
                    </div>

                    {error && (
                      <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                        {error}
                      </p>
                    )}

                    <Button type="submit" className="w-full mt-2" disabled={loading}>
                      {loading ? "Enviando..." : "Enviar enlace"}
                    </Button>
                  </form>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                  setRecoverSent(false);
                }}
                className="w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground mt-5 transition-colors"
              >
                Volver a iniciar sesión
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
