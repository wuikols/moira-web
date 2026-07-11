import { createHash } from "crypto";
import { formatCLP, formatDate } from "@/lib/utils";
import { formatCuentasBancarias } from "@/lib/cuentas-bancarias";
import type { ContratoHito, RepresentanteLegal, CuentaBancaria } from "@/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

export interface DatosContrato {
  fechaContrato: string;
  nombreCliente: string;
  nombrePareja?: string;
  rutCliente: string;
  direccionCliente?: string;
  telefonoCliente?: string;
  representanteLegalCliente?: string;
  numeroPropuesta: string;
  versionPropuesta: number;
  tipoEvento: string;
  fechaEvento: string;
  lugarEvento: string;
  montoTotal: number;
  hitos: Pick<ContratoHito, "descripcion" | "monto" | "fecha_vencimiento">[];
  /** Anexo A — ítems de la Ficha Técnica del Evento, congelados al generar el contrato. */
  items: { descripcion: string; cantidad: number; precioUnitario: number }[];
  politicaCancelacionCliente: string;
  // Datos de la productora — vienen de la configuración del sitio
  // (getDatosEmpresa), nunca se leen de env directamente acá.
  razonSocialProductora: string;
  rutProductora: string;
  nombreComercialProductora: string;
  direccionProductora?: string;
  comunaProductora?: string;
  emailProductora?: string;
  representantesLegalesProductora?: RepresentanteLegal[];
  cuentasBancariasProductora?: CuentaBancaria[];
}

/**
 * Cláusula de comparecencia: identifica a las partes al inicio del contrato.
 * Si hay representante(s) legal(es) de la Productora cargados en Ajustes →
 * Empresa y sitio, se listan con RUT; si no hay ninguno cargado todavía,
 * cae a un texto genérico para no dejar el contrato con datos vacíos
 * (mismo criterio que ContratoPDF.tsx, el PDF descargable de este mismo
 * contrato).
 */
function construirClausulaComparecencia(datos: DatosContrato): string {
  const { razonSocialProductora, rutProductora } = datos;

  let representacionProductora: string;
  const representantes = datos.representantesLegalesProductora;
  if (representantes && representantes.length > 0) {
    const partes = representantes.map((r) => {
      const detalles = [
        `RUT ${escapeHtml(r.rut)}`,
        r.profesion ? `de profesión ${escapeHtml(r.profesion)}` : null,
        r.direccion ? `domiciliado(a) en ${escapeHtml(r.direccion)}` : null,
        r.comuna ? `comuna de ${escapeHtml(r.comuna)}` : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `${escapeHtml(r.nombre)}, ${detalles}`;
    });
    representacionProductora = `representada legalmente por ${partes.join("; y por ")}`;
  } else {
    representacionProductora = "representada legalmente según consta en su respectiva escritura de constitución";
  }

  const representacionCliente = datos.representanteLegalCliente
    ? `, representado(a) legalmente por <strong>${escapeHtml(datos.representanteLegalCliente)}</strong>`
    : "";

  return `
    <p><strong>${escapeHtml(razonSocialProductora)}</strong>, RUT ${escapeHtml(rutProductora)}
    ${datos.direccionProductora ? `, con domicilio comercial en ${escapeHtml(datos.direccionProductora)}${datos.comunaProductora ? `, comuna de ${escapeHtml(datos.comunaProductora)}` : ""}` : ""}
    ${datos.emailProductora ? `, correo electrónico institucional ${escapeHtml(datos.emailProductora)}` : ""},
    que opera bajo el nombre comercial <strong>${escapeHtml(datos.nombreComercialProductora)}</strong>,
    ${representacionProductora}, en adelante "la Productora"; y</p>
    <p><strong>${escapeHtml(datos.nombreCliente)}</strong>${datos.nombrePareja ? ` y <strong>${escapeHtml(datos.nombrePareja)}</strong>` : ""},
    RUT ${escapeHtml(datos.rutCliente)}${datos.direccionCliente ? `, con domicilio en ${escapeHtml(datos.direccionCliente)}` : ""}${datos.telefonoCliente ? `, teléfono de contacto ${escapeHtml(datos.telefonoCliente)}` : ""}${representacionCliente},
    en adelante "el Cliente";</p>`;
}

/**
 * Genera el HTML final del contrato — este texto es el documento legal que
 * ve y firma el cliente, y de aquí se calcula el hash de integridad.
 * Adaptado a partir de un marco jurídico de referencia (Código Civil, Ley
 * N° 19.496 sobre Protección de los Derechos de los Consumidores, Ley N°
 * 17.336 sobre Propiedad Intelectual, Ley N° 19.799 sobre Documentos
 * Electrónicos y Firma Electrónica, Ley N° 21.719 de Protección de Datos
 * Personales) — ver legal-drafts/plantilla-contrato-servicios.md para el
 * detalle y las notas de la revisión legal.
 */
export function renderContratoHtml(datos: DatosContrato): string {
  const totalItems = datos.items.reduce((acc, it) => acc + it.cantidad * it.precioUnitario, 0);
  const filasItems = datos.items
    .map(
      (it) => `
        <tr>
          <td>${escapeHtml(it.descripcion)}</td>
          <td>${it.cantidad}</td>
          <td>${formatCLP(it.precioUnitario)}</td>
          <td>${formatCLP(it.cantidad * it.precioUnitario)}</td>
        </tr>`
    )
    .join("");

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
    ${construirClausulaComparecencia(datos)}
    <p>vienen en celebrar el siguiente contrato de prestación de servicios, que se regirá
    por las cláusulas que a continuación se expresan.</p>

    <h2>1. Objeto del contrato y alcance de los servicios</h2>
    <p><strong>1.1</strong> La Productora se obliga a prestar al Cliente los servicios de
    producción integral detallados en la Cotización N° ${escapeHtml(datos.numeroPropuesta)} (versión
    ${datos.versionPropuesta}), para el evento <strong>${escapeHtml(datos.tipoEvento)}</strong>
    a realizarse el día <strong>${escapeHtml(datos.fechaEvento)}</strong> en
    <strong>${escapeHtml(datos.lugarEvento)}</strong>, según el detalle de servicios,
    equipamiento y condiciones técnicas que se adjunta como <strong>Anexo A — Ficha
    Técnica del Evento</strong> y forma parte integrante de este contrato.</p>
    <p><strong>1.2</strong> El Anexo A detalla, según corresponda al servicio contratado: las
    etapas de planificación y coordinación; el diseño y escenografía (sujeto a
    aprobación previa y escrita del Cliente — cualquier cambio posterior a dicha
    aprobación podrá generar cargos adicionales por modificación operativa); y el
    equipamiento de producción audiovisual e infraestructura (sonido, pantallas,
    iluminación, cabina de DJ, efectos especiales y transmisión en vivo, cuando
    aplique).</p>
    <p><strong>1.3 Cláusula de exclusión expresa.</strong> Cualquier servicio, equipamiento
    técnico, personal de staff, insumo o infraestructura que no se encuentre
    explícitamente listado en el Anexo A se entenderá como <strong>no incluido</strong>,
    sin obligación de la Productora de proveerlo. Todo servicio adicional deberá
    cotizarse y aprobarse por separado antes de su ejecución.</p>

    <h2>Anexo A — Ficha Técnica del Evento</h2>
    <table>
      <thead><tr><th>Descripción</th><th>Cant.</th><th>Precio unitario</th><th>Subtotal</th></tr></thead>
      <tbody>${filasItems}</tbody>
      <tfoot><tr><td colspan="3"><strong>Total</strong></td><td><strong>${formatCLP(totalItems)}</strong></td></tr></tfoot>
    </table>

    <h2>2. Precio y forma de pago</h2>
    <p><strong>2.1</strong> El precio total de los servicios es de <strong>${formatCLP(datos.montoTotal)}</strong>
    (IVA incluido), que se pagará conforme al siguiente calendario de hitos:</p>
    <table>
      <thead><tr><th>Hito</th><th>Monto</th><th>Fecha de vencimiento</th></tr></thead>
      <tbody>${filasHitos}</tbody>
    </table>
    <p><strong>2.2</strong> El anticipo de reserva bloquea la fecha en el calendario técnico
    de la Productora y tiene el carácter de indemnización de perjuicios preestablecida
    en caso de desistimiento del Cliente conforme a la cláusula 5; por lo tanto,
    <strong>no es reembolsable</strong> bajo ningún supuesto salvo lo dispuesto en la
    cláusula 6 (fuerza mayor).</p>
    <p><strong>2.3</strong> El saldo final es exigible con un mínimo de 15 días corridos de
    anticipación a la fecha del evento. El no pago del saldo final dentro de ese plazo
    faculta a la Productora para suspender de inmediato el montaje técnico y para
    resolver este contrato por incumplimiento imputable al Cliente, reteniendo todo lo
    pagado a la fecha, sin perjuicio de las demás acciones legales que correspondan.</p>
    <p><strong>2.4 Medios de pago.</strong> El pago se realiza por transferencia bancaria a
    nombre de ${escapeHtml(datos.razonSocialProductora)}, RUT ${escapeHtml(datos.rutProductora)},
    a la(s) siguiente(s) cuenta(s): ${escapeHtml(formatCuentasBancarias(datos.cuentasBancariasProductora ?? []))},
    sin costo adicional. Si el Cliente opta por pagar mediante pasarelas de pago
    online (por ejemplo Webpay, Stripe o Flow), las comisiones de procesamiento de esa
    transacción serán de su exclusivo cargo y se adicionarán al monto facturado.</p>
    <p><strong>2.5 Morosidad.</strong> El atraso en el pago de cualquier hito devengará el
    interés máximo convencional permitido por la ley chilena para operaciones no
    reajustables, y facultará a la Productora para suspender el acceso del Cliente a
    los micrositios o planeadores digitales provistos para el evento, sin perjuicio de
    lo dispuesto en la cláusula 2.3.</p>

    <h2>3. Obligaciones del Cliente</h2>
    <p>El Cliente se obliga a: (a) entregar oportunamente la información necesaria para
    la ejecución del evento (lista de invitados, restricciones alimentarias o de salud
    relevantes, requerimientos especiales, etc.); (b) permitir el acceso al lugar del
    evento en los horarios acordados para montaje, pruebas y desmontaje; (c) cumplir el
    calendario de pagos indicado en la cláusula 2; (d) cuando el evento se realice en un
    recinto de terceros, gestionar con dicho recinto un suministro eléctrico
    estabilizado adecuado para el equipamiento de la Productora o, en su defecto,
    contratar un grupo generador de respaldo con las especificaciones técnicas que la
    Productora le indique.</p>

    <h2>4. Subcontratación y personal del evento</h2>
    <p><strong>4.1</strong> El Cliente autoriza expresamente a la Productora a contratar
    personal propio o externo bajo modalidad freelance (fotógrafos, DJs, técnicos de
    iluminación y sonido, personal de seguridad, coordinadores de campo, etc.) para la
    ejecución del evento.</p>
    <p><strong>4.2</strong> Todo el personal destinado al evento depende exclusiva y
    laboralmente de la Productora o del subcontratista correspondiente. El Cliente
    queda totalmente exento de cualquier relación de subordinación, dependencia,
    obligación previsional o laboral con dicho personal. La Productora se obliga a
    mantener al Cliente indemne frente a cualquier reclamo o demanda de carácter
    laboral relacionada con ese personal.</p>

    <h2>5. Política de cancelación y reprogramación</h2>
    <p><strong>5.1 Cancelación por el Cliente.</strong> En caso de cancelación del evento por
    causas atribuibles al Cliente, se aplicará la siguiente retención sobre el anticipo
    y montos ya pagados: ${escapeHtml(datos.politicaCancelacionCliente)}</p>
    <p><strong>5.2 Inaplicabilidad del derecho de retracto.</strong> De conformidad con el
    artículo 3 bis letra b) de la Ley N° 19.496, el Cliente declara conocer y aceptar
    que, tratándose de un contrato de prestación de servicios de esparcimiento con
    fecha de ejecución específica, no aplica el derecho de retracto o desistimiento
    unilateral una vez firmado este contrato, siendo vinculante de inmediato.</p>
    <p><strong>5.3 Reprogramación.</strong> Toda solicitud de cambio de fecha por parte del
    Cliente estará sujeta a la disponibilidad del calendario técnico de la Productora.
    El Cliente deberá asumir los costos de almacenamiento, las penalizaciones de
    proveedores subcontratados (recintos, banqueteras, etc.) y una tasa administrativa
    de reprogramación equivalente al 10% del valor total del contrato.</p>

    <h2>6. Fuerza mayor o caso fortuito</h2>
    <p><strong>6.1</strong> Se entiende por fuerza mayor o caso fortuito, conforme al
    artículo 45 del Código Civil, todo evento imprevisto e imposible de resistir,
    incluyendo de forma enunciativa y no limitativa: terremotos, maremotos,
    condiciones climáticas extremas que impidan el montaje seguro de estructuras al
    aire libre, huelgas generales de transporte, epidemias o cuarentenas decretadas
    por la autoridad sanitaria, y la revocación, suspensión o no otorgamiento de
    permisos municipales o de seguridad civil necesarios para el evento por causas
    ajenas a la Productora.</p>
    <p><strong>6.2</strong> Configurada una causa de fuerza mayor, las obligaciones de ambas
    partes se suspenderán temporalmente sin derecho a indemnización de perjuicios. Las
    partes acordarán de buena fe una nueva fecha dentro de los 12 meses siguientes. Si
    el evento se cancela definitivamente por esta causa, la Productora devolverá los
    montos recibidos, deduciendo los gastos ya ejecutados, viáticos incurridos,
    servicios de diseño ya entregados y las sumas retenidas por proveedores externos
    que no sean reembolsables.</p>

    <h2>7. Responsabilidad técnica y del Cliente sobre el equipamiento</h2>
    <p><strong>7.1 Infraestructura eléctrica.</strong> La Productora no será responsable por
    la interrupción total o parcial del evento ni por daños en su equipamiento cuando
    estos sean provocados por fluctuaciones de voltaje, caídas de fase o cortes en el
    suministro eléctrico provisto por el recinto, conforme a la obligación del Cliente
    indicada en la cláusula 3(d).</p>
    <p><strong>7.2 Daños al equipamiento por terceros.</strong> El Cliente responderá civil y
    solidariamente por cualquier pérdida, hurto, rotura o daño material que sufra el
    equipamiento de la Productora (cámaras, ópticas, luces, pantallas, sistemas de
    sonido, etc.) causado por conducta negligente o dolosa de sus invitados,
    asistentes, o del propio Cliente durante el evento. El Cliente se obliga a
    reembolsar el valor de reposición o reparación del equipo dañado dentro de los 5
    días siguientes a la entrega de la cotización correspondiente.</p>
    <p><strong>7.3 Registro audiovisual.</strong> La responsabilidad de la Productora
    respecto del registro fotográfico y de video queda limitada cuando la falta de
    captura de hitos específicos de la pauta se deba a obstrucciones físicas de los
    invitados, condiciones de iluminación ajenas al control de la Productora, o
    alteraciones repentinas del cronograma por parte del Cliente.</p>

    <h2>8. Propiedad intelectual y derechos de imagen</h2>
    <p><strong>8.1</strong> Conforme a la Ley N° 17.336 sobre Propiedad Intelectual, la
    Productora (y/o los fotógrafos, videógrafos o diseñadores subcontratados) mantiene
    de forma exclusiva los derechos morales y patrimoniales sobre todas las
    fotografías, videos, diseños escenográficos y elementos gráficos creados para el
    evento.</p>
    <p><strong>8.2</strong> Se otorga al Cliente una licencia de uso personal, no comercial,
    no transferible e ilimitada en el tiempo, para reproducir y compartir las imágenes
    y videos del evento en entornos privados y redes sociales personales. Queda
    prohibida la venta, edición por terceros, alteración o uso comercial de dicho
    material sin autorización previa, expresa y por escrito de la Productora.</p>
    <p><strong>8.3</strong> El Cliente autoriza de forma gratuita, expresa e irrevocable a la
    Productora a utilizar fragmentos del registro audiovisual y fotográfico del evento
    para su portafolio, sitio web institucional y campañas de marketing digital en
    redes sociales.</p>

    <h2>9. Protección de datos personales</h2>
    <p><strong>9.1</strong> La Productora actúa como Responsable del Tratamiento de los
    datos personales que el Cliente le proporcione, y los utilizará únicamente para la
    cotización, facturación y ejecución logística del evento, conforme a su Política de
    Privacidad disponible en ${SITE_URL}/legal/privacidad y a la Ley N° 21.719 de
    Protección de Datos Personales.</p>
    <p><strong>9.2</strong> Cuando el evento contemple confirmación de asistencia (RSVP) con
    recopilación de nombres, correos, alergias o restricciones alimenticias de los
    invitados, el Cliente declara haber obtenido de forma lícita el consentimiento
    libre, específico e informado de sus invitados antes de proporcionar esos datos a
    la Productora. Esta información se clasifica como dato sensible y se procesará
    bajo medidas de seguridad reforzadas.</p>
    <p><strong>9.3</strong> La Productora podrá compartir los listados de invitados y
    restricciones relevantes únicamente con los proveedores (banquetería, transporte,
    recintos, etc.) subcontratados para la ejecución del evento, bajo un acuerdo de
    tratamiento de datos personales (DPA) que garantice la confidencialidad de dicha
    información.</p>
    <p><strong>9.4</strong> El Cliente y sus invitados pueden ejercer sus derechos de
    acceso, rectificación, supresión, oposición, portabilidad y bloqueo de sus datos
    personales escribiendo a ${escapeHtml(datos.emailProductora ?? "ventas@moirasproducciones.cl")}.</p>

    <h2>10. Firma electrónica</h2>
    <p><strong>10.1</strong> Este contrato se suscribe mediante Firma Electrónica Simple
    (FES), conforme a la Ley N° 19.799 sobre Documentos Electrónicos y Firma
    Electrónica.</p>
    <p><strong>10.2</strong> El proceso de firma consiste en: (a) confirmación del RUT y
    datos de identificación del Cliente; (b) verificación de su identidad mediante un
    código de un solo uso (OTP) enviado al correo electrónico registrado para este
    contrato; (c) generación de un registro de auditoría que incluye la dirección IP,
    fecha y hora (timestamp) de la firma, y un hash criptográfico (SHA-256) del
    documento firmado, que garantiza su integridad e inalterabilidad posterior.</p>
    <p><strong>10.3</strong> Las partes reconocen que la Firma Electrónica Simple así
    generada tiene el mismo valor probatorio que la firma manuscrita para los efectos
    de este contrato, tratándose de un acuerdo comercial de naturaleza privada.</p>

    <h2>11. Ley aplicable y jurisdicción</h2>
    <p><strong>11.1</strong> Las partes se obligan a resolver de buena fe y mediante
    negociación directa cualquier diferencia o controversia antes de recurrir a
    instancias judiciales.</p>
    <p><strong>11.2</strong> Este contrato se rige por las leyes de la República de Chile.
    Para todos los efectos legales y procesales derivados de este contrato, las partes
    fijan su domicilio en la ciudad de Santiago, prorrogando la competencia de forma
    exclusiva ante los Tribunales Ordinarios de Justicia de dicha jurisdicción.</p>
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
