"use client";

import { Toaster } from "sileo";
import { useTheme } from "next-themes";

export default function SileoToaster() {
  const { resolvedTheme } = useTheme();

  return (
    <Toaster
      position="bottom-right"
      // sileo@0.1.5 tiene sus colores de fondo "light"/"dark" invertidos
      // internamente (theme="light" pinta el toast oscuro y viceversa),
      // por lo que se invierte el valor aquí para que coincida con el
      // tema real del sitio.
      theme={resolvedTheme === "dark" ? "light" : "dark"}
      options={{ duration: 4000 }}
    />
  );
}
