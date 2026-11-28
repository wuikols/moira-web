import type { Barra } from "./Barras";

/** Primer día del mes más antiguo que muestra el historial. */
export function inicioHistorial(meses: number): Date {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth() - (meses - 1), 1);
}

/** Suma por mes (`fecha` en formato ISO) para los últimos `meses` meses. */
export function historialMensual(filas: { fecha: string | null; valor?: number | null }[], meses = 6): Barra[] {
  const inicio = inicioHistorial(meses);
  return Array.from({ length: meses }, (_, i) => {
    const mes = new Date(inicio.getFullYear(), inicio.getMonth() + i, 1);
    const clave = `${mes.getFullYear()}-${String(mes.getMonth() + 1).padStart(2, "0")}`;
    return {
      etiqueta: mes.toLocaleDateString("es-CL", { month: "short" }),
      valor: filas.filter((f) => f.fecha?.startsWith(clave)).reduce((acc, f) => acc + (f.valor ?? 1), 0),
    };
  });
}
