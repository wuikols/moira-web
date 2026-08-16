import type { CuentaBancaria } from "@/types";

/**
 * Texto plano listando la(s) cuenta(s) bancaria(s) configurada(s), para la
 * cláusula de medios de pago del Contrato (PDF y HTML firmable). Sin cuentas
 * cargadas, no se inventa un número — se deja explícito que falta coordinar.
 */
export function formatCuentasBancarias(cuentas: CuentaBancaria[]): string {
  if (!cuentas || cuentas.length === 0) {
    return "(datos bancarios a coordinar directamente con el equipo de ventas)";
  }
  return cuentas
    .map((c) => {
      const email = c.emailTransferencias ? `, confirmar a ${c.emailTransferencias}` : "";
      return `${c.banco}, ${c.tipoCuenta} N° ${c.numeroCuenta}${email}`;
    })
    .join("; ");
}
