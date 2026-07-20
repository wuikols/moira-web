"use client";

import { Toaster } from "sileo";

/**
 * theme="system" deja que sileo detecte el tema con su propia lógica
 * interna — se probó invertir manualmente el valor de next-themes
 * (theme="dark" cuando el sitio está en claro y viceversa) por un supuesto
 * bug de colores invertidos en sileo@0.1.5, pero el toast se veía mal en
 * ambos modos con ese hack, así que probablemente el diagnóstico original
 * era incorrecto — se saca la inversión especulativa.
 */
export default function SileoToaster() {
  return <Toaster position="bottom-right" theme="system" options={{ duration: 4000 }} />;
}
