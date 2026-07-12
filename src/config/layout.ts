/**
 * Fuente única de verdad para las medidas del chrome compartido del panel
 * (AdminShell/AdminSidebar/AdminHeader) — Etapa D9, decisión #3. Evita que
 * el alto del header y el ancho del sidebar queden hardcodeados en dos
 * lugares que se puedan desincronizar en un cambio futuro.
 */
export const HEADER_ALTO_PX = 64; // h-16
export const SIDEBAR_ANCHO_EXPANDIDO_PX = 224; // w-56
export const SIDEBAR_ANCHO_COLAPSADO_PX = 68; // w-[68px]
