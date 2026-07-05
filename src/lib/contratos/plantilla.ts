import { createHash } from "crypto";
import { formatCLP, formatDate } from "@/lib/utils";
import type { ContratoHito } from "@/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

export interface DatosContrato {
  fechaContrato: string;
  nombreCliente: string;
  nombrePareja?: string;
  rutCliente: string;
  numeroPropuesta: string;
  versionPropuesta: number;
  tipoEvento: string;
  fechaEvento: string;
  lugarEvento: string;
  montoTotal: number;
  hitos: Pick<ContratoHito, "descripcion" | "monto" | "fecha_vencimiento">[];
  politicaCancelacionCliente: string;
  // Datos de la productora — vienen de la configuración del sitio
  // (getDatosEmpresa), nunca se leen de env directamente acá.
  razonSocialProductora: string;
  rutProductora: string;
  nombreComercialProductora: string;
}

/**
 * Genera el HTML final del contrato — este texto es el documento legal que
 * ve y firma el cliente, y de aquí se calcula el hash de integridad. Es un
 * primer borrador (ver legal-drafts/plantilla-contrato-servicios.md),
 * pendiente de revisión por un abogado antes de usarse con clientes reales;
 * ese aviso NUNCA debe imprimirse dentro de este HTML — solo es contexto
 * interno para quien mantiene el código.
 */
export function renderContratoHtml(datos: DatosContrato): string {
  const { razonSocialProductora, rutProductora } = datos;

  const filasHitos = datos.hitos
    .map(
      (h) => `
        <tr>
          <td>${escapeHtml(h.descripcion)}</td>
          <td>${formatCLP(h.monto)}</td>
          <td>${h.fecha_vencimiento ? formatDate(h.fecha_vencimiento) : "Al firmar este contrato"}</td>
        </tr>`
    )
    .join("");

  return `
    <h1>Contrato de Prestación de Servicios de Producción de Eventos</h1>
    <p>En Santiago de Chile, a ${formatDate(datos.fechaContrato)}, entre:</p>
    <p><strong>${escapeHtml(razonSocialProductora)}</strong>, RUT ${escapeHtml(rutProductora)},
    que opera bajo el nombre comercial <strong>${escapeHtml(datos.nombreComercialProductora)}</strong>, en adelante
    "la Productora"; y</p>
    <p><strong>${escapeHtml(datos.nombreCliente)}</strong>${datos.nombrePareja ? ` y <strong>${escapeHtml(datos.nombrePareja)}</strong>` : ""},
    RUT ${escapeHtml(datos.rutCliente)}, en adelante "el Cliente";</p>
    <p>se acuerda el siguiente contrato de prestación de servicios.</p>

    <h2>1. Objeto del contrato</h2>
    <p>La Productora se obliga a prestar al Cliente los servicios de producción
    detallados en la Cotización N° ${escapeHtml(datos.numeroPropuesta)} (versión
    ${datos.versionPropuesta}), para el evento <strong>${escapeHtml(datos.tipoEvento)}</strong>
    a realizarse el día <strong>${escapeHtml(datos.fechaEvento)}</strong> en
    <strong>${escapeHtml(datos.lugarEvento)}</strong>, según el detalle de servicios
    contratados que forma parte integrante de este contrato.</p>

    <h2>2. Precio y forma de pago</h2>
    <p>El precio total de los servicios es de <strong>${formatCLP(datos.montoTotal)}</strong>
    (IVA incluido), que se pagará conforme al siguiente calendario de hitos:</p>
    <table>
      <thead><tr><th>Hito</th><th>Monto</th><th>Fecha de vencimiento</th></tr></thead>
      <tbody>${filasHitos}</tbody>
    </table>
    <p>El no pago de cualquier hito en la fecha convenida faculta a la Productora
    para suspender la ejecución de los servicios hasta que se regularice el pago,
    sin perjuicio de las demás acciones legales que correspondan.</p>

    <h2>3. Alcance de los servicios</h2>
    <p>Los servicios contratados, su descripción detallada, cantidades y
    condiciones técnicas se especifican en la propuesta comercial aprobada por
    el Cliente, que forma parte integrante de este contrato. Cualquier servicio
    adicional no incluido deberá cotizarse y aprobarse por separado antes de su
    ejecución.</p>

    <h2>4. Obligaciones del Cliente</h2>
    <p>El Cliente se obliga a: (a) entregar oportunamente la información
    necesaria para la ejecución del evento (lista de invitados, restricciones
    alimentarias, requerimientos especiales, etc.); (b) permitir el acceso al
    lugar del evento en los horarios acordados para montaje, pruebas y
    desmontaje; (c) cumplir el calendario de pagos indicado en la cláusula 2.</p>

    <h2>5. Política de cancelación y fuerza mayor</h2>
    <p><strong>5.1 Cancelación por el Cliente:</strong> en caso de cancelación del
    evento por causas atribuibles al Cliente, se aplicarán las siguientes
    penalidades sobre el anticipo y montos ya pagados:
    ${escapeHtml(datos.politicaCancelacionCliente)}</p>
    <p><strong>5.2 Fuerza mayor:</strong> ninguna de las partes será responsable
    por el incumplimiento de sus obligaciones cuando este se deba a caso
    fortuito o fuerza mayor (desastres naturales, actos de autoridad, pandemias
    u otros eventos imprevisibles e irresistibles), debiendo notificar a la otra
    parte tan pronto sea posible. En tal caso, las partes acordarán de buena fe
    una nueva fecha o la restitución proporcional de los montos pagados por
    servicios no ejecutados.</p>

    <h2>6. Protección de datos personales</h2>
    <p>La Productora tratará los datos personales que el Cliente le proporcione
    (incluyendo los de sus invitados) conforme a su Política de Privacidad,
    disponible en ${SITE_URL}/legal/privacidad, y a la Ley N° 21.719 sobre
    Protección de Datos Personales. Cuando sea necesario compartir datos con
    proveedores externos para la ejecución del evento, la Productora exigirá a
    dichos proveedores un acuerdo de tratamiento de datos (DPA) que limite el
    uso de esa información exclusivamente a los fines de este evento.</p>

    <h2>7. Firma electrónica</h2>
    <p>Este contrato se suscribe mediante firma electrónica simple, conforme a
    la Ley N° 19.799, asociando la identidad del firmante mediante
    verificación por correo electrónico y código de un solo uso, y quedando
    registro de la fecha, hora, dirección IP y navegador utilizado como
    respaldo de la transacción. Las partes reconocen que la firma electrónica
    simple así generada tiene el mismo valor probatorio que la firma
    manuscrita para los efectos de este contrato, tratándose de un acuerdo
    comercial de naturaleza privada.</p>

    <h2>8. Ley aplicable y jurisdicción</h2>
    <p>Este contrato se rige por las leyes de la República de Chile. Cualquier
    controversia derivada de este contrato será sometida a los tribunales
    ordinarios de justicia de Santiago.</p>
  `.trim();
}

export function hashDocumento(html: string): string {
  return createHash("sha256").update(html).digest("hex");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
