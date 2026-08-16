"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Toaster } from "sileo";

/**
 * theme="system" en sileo NO lee el tema real del sitio: internamente
 * resuelve con su propio window.matchMedia("prefers-color-scheme"), sin
 * enterarse del toggle manual de next-themes (attribute="class" en
 * ThemeProvider). Si alguien cambia el tema del sitio a mano sin que
 * coincida con el del sistema operativo, los colores del toast quedan
 * desincronizados de la página — por eso se le pasa el resolvedTheme real
 * de next-themes en vez de "system". mounted evita el mismatch de
 * hidratación (resolvedTheme es undefined en el primer render de servidor).
 */
export default function SileoToaster() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <Toaster
      position="top-right"
      theme={mounted ? (resolvedTheme === "dark" ? "dark" : "light") : undefined}
      options={{ duration: 4000 }}
    />
  );
}
