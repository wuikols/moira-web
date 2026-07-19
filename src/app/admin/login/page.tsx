"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "motion/react";
import { loginConUsername, recuperarPasswordPorUsername } from "./actions";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";
import Logo from "@/components/layout/Logo";

const ERROR_GOOGLE_NO_AUTORIZADO =
  "Tu cuenta de Google no tiene acceso a este panel. Pide al administrador que te cree una cuenta.";
const ERROR_GOOGLE_GENERICO =
  "No pudimos iniciar sesión con Google. Intenta nuevamente.";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const errorCode = new URLSearchParams(window.location.search).get("error");
    if (errorCode === "no_autorizado") return ERROR_GOOGLE_NO_AUTORIZADO;
    if (errorCode === "google") return ERROR_GOOGLE_GENERICO;
    return null;
  });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "recover">("login");
  const [recoverSent, setRecoverSent] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (window.location.search.includes("error=")) {
      window.history.replaceState(null, "", "/admin/login");
    }
  }, []);

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/admin/auth/callback`,
        queryParams: {
          hd: "moirasproducciones.cl",
          prompt: "select_account",
        },
      },
    });
    if (error) {
      setError(ERROR_GOOGLE_GENERICO);
      setGoogleLoading(false);
    }
  }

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

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, type: "spring", stiffness: 200, damping: 20 }}
        className="relative z-10 w-full max-w-md"
      >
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

              <div className="flex items-center gap-3 my-5">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">o</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full gap-2.5"
                disabled={googleLoading}
                onClick={handleGoogleLogin}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.82Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09A11.998 11.998 0 0 0 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.26a12 12 0 0 0 0 10.76l4.01-3.09Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.26 6.62l4.01 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
                  />
                </svg>
                {googleLoading ? "Redirigiendo..." : "Continuar con Google"}
              </Button>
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
      </motion.div>
    </div>
  );
}
