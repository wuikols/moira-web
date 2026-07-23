import type { ContratoHito, Pago, HitoConEstadoPago, EstadoHitoPago } from "@/types";

/**
 * Distribuye los pagos en cascada sobre los hitos del contrato, en su orden
 * (`orden`), acumulando el saldo restante de un pago hacia el hito
 * siguiente. El estado de cada hito se deriva acá — nunca se guarda en la
 * base de datos, así que siempre refleja el historial real de pagos.
 *
 * Ejemplo: hito1=$1.000.000, hito2=$1.000.000. Pago de $950.000 dentro de
 * un pago posterior de $1.000.000 → hito1 pagado, hito2 con $950.000
 * abonados (parcial), el saldo pendiente se completa con el próximo pago.
 */
export function calcularEstadoHitos(hitos: ContratoHito[], pagos: Pago[]): HitoConEstadoPago[] {
  const hitosOrdenados = [...hitos].sort((a, b) => a.orden - b.orden);
  const totalPagado = pagos.reduce((acc, p) => acc + p.monto, 0);

  let disponible = totalPagado;
  return hitosOrdenados.map((hito) => {
    const montoPagado = Math.min(disponible, hito.monto);
    disponible = Math.max(0, disponible - hito.monto);
    const saldo = hito.monto - montoPagado;
    const estado: EstadoHitoPago = montoPagado <= 0 ? "pendiente" : saldo <= 0 ? "pagado" : "parcial";
    return { ...hito, estado, montoPagado, saldo };
  });
}

/** Suma pendiente de cobro de un contrato: monto total de sus hitos menos lo ya pagado. */
export function calcularPendienteContrato(hitos: ContratoHito[], pagos: Pago[]): number {
  const totalHitos = hitos.reduce((acc, h) => acc + h.monto, 0);
  const totalPagado = pagos.reduce((acc, p) => acc + p.monto, 0);
  return Math.max(0, totalHitos - totalPagado);
}
