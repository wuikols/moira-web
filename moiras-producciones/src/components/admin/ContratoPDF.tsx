import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { Contrato, ContratoHito, FichaTecnicaEventoItem } from "@/types";
import { PdfFooter, pdfSharedStyles, PDF_COLORS, resolveLogoUrl, formatFechaEventoCorta, formatHorarioEvento, formatFechaHora } from "./pdf/PdfBrand";
import { formatCuentasBancarias } from "@/lib/cuentas-bancarias";

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    fontFamily: "Inter",
    color: PDF_COLORS.ink,
    paddingTop: 36,
    paddingBottom: 60, // para el footer fijo
  },
  // El padding de un contenedor normal NO se repite de forma confiable en las
  // páginas que Next/react-pdf genera automáticamente por desborde de texto
  // (comprobado empíricamente) — por eso el margen superior va en el propio
  // <Page>, que sí se re-aplica en cada página física. La franja de color,
  // para poder seguir pegada al borde real de cada hoja, "escapa" de ese
  // padding con posición absoluta y un offset negativo exacto.
  topBarEscape: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  pageBody: {
    flex: 1,
    flexDirection: "column",
  },
  contenidoFlujo: {
    paddingHorizontal: 44,
  },
  firmasWrap: {
    paddingHorizontal: 44,
    paddingTop: 24,
  },
  h2: {
    fontSize: 11,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginTop: 16,
    marginBottom: 8,
  },
  p: {
    fontSize: 9,
    lineHeight: 1.6,
    marginBottom: 8,
    textAlign: "justify",
    color: PDF_COLORS.muted,
  },
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase" },
  thValue: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  tdDescTitle: { flex: 2, fontSize: 9, fontWeight: 700, color: PDF_COLORS.ink },
  tdValue: { flex: 1, fontSize: 9, color: PDF_COLORS.muted, textAlign: "right" },
  thCant: { flex: 0.5, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "center" },
  tdCant: { flex: 0.5, fontSize: 9, color: PDF_COLORS.muted, textAlign: "center" },
  tdItemTotal: { flex: 1, fontSize: 9, fontWeight: 700, color: PDF_COLORS.ink, textAlign: "right" },
  totalItemsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingTop: 8,
    paddingRight: 2,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.borderStrong,
  },
  logo: {
    width: 110,
    height: 40.5,
    objectFit: "contain",
    marginBottom: 6,
  },
  companyName: {
    fontSize: 10,
    fontWeight: 700,
    color: PDF_COLORS.ink,
  },
  companyInfo: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedLight,
    lineHeight: 1.3,
  },
  folioText: {
    fontSize: 10,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    textAlign: "right",
  },
  folioMeta: {
    fontSize: 8,
    color: PDF_COLORS.mutedLight,
    textAlign: "right",
    marginTop: 2,
  },
  titleBlock: {
    alignItems: "center",
    marginBottom: 18,
  },
  titleMain: {
    fontSize: 14,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  titleSub: {
    fontSize: 9,
    fontWeight: 600,
    color: PDF_COLORS.mutedLight,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 2,
  },
  signaturesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureBox: {
    width: "45%",
    alignItems: "center",
  },
  signatureBoxTop: {
    height: 105,
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 6,
  },
  timbre: {
    width: 95,
    height: 95,
    objectFit: "contain",
    position: "relative",
    top: 20,
  },
  signatureLine: {
    borderTopWidth: 2,
    width: "100%",
    paddingTop: 12,
    alignItems: "center",
  },
  firmaVerificadaTitulo: {
    fontSize: 9,
    fontWeight: 700,
    marginBottom: 4,
    textAlign: "center",
  },
  firmaVerificadaDato: {
    fontSize: 8,
    color: PDF_COLORS.ink,
    marginBottom: 2,
    textAlign: "center",
  },
  signatureTitle: {
    fontWeight: 700,
    fontSize: 9,
    color: PDF_COLORS.ink,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  signatureText: {
    fontSize: 9,
    color: PDF_COLORS.muted,
    marginBottom: 2,
  },
});

interface Props {
  contrato: Contrato;
  hitos: ContratoHito[];
  items: FichaTecnicaEventoItem[];
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
    hora_inicio?: string;
    hora_termino?: string;
    lugar_evento: string;
    email?: string;
  };
  rutCliente?: string;
  direccionCliente?: string;
  telefonoCliente?: string;
  representanteCliente?: string;
  empresa?: DatosEmpresa;
  folio: string;
}

/**
 * Cláusula de comparecencia: identifica a las partes al inicio del contrato.
 * Si hay representante(s) legal(es) cargados en Ajustes → Empresa y sitio,
 * se listan con RUT, profesión y domicilio (formato legal chileno estándar).
 * Si no hay ninguno cargado todavía, cae a un texto genérico para no dejar
 * el contrato con datos vacíos.
 */
function construirClausulaComparecencia(
  razonSocial: string,
  rutEmpresa: string,
  direccionEmpresa: string | undefined,
  comunaEmpresa: string | undefined,
  emailEmpresa: string | undefined,
  representantes: DatosEmpresa["representantesLegales"] | undefined,
  nombreCliente: string,
  rutCliente?: string,
  direccionCliente?: string,
  telefonoCliente?: string,
  representanteCliente?: string
): string {
  let representacion: string;
  if (representantes && representantes.length > 0) {
    const partes = representantes.map((r) => {
      const detalles = [
        `RUT ${r.rut}`,
        r.profesion ? `de profesión ${r.profesion}` : null,
        r.direccion ? `domiciliado(a) en ${r.direccion}` : null,
        r.comuna ? `comuna de ${r.comuna}` : null,
        r.provincia ? `provincia de ${r.provincia}` : null,
        r.region ? `región de ${r.region}` : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `${r.nombre}, ${detalles}`;
    });
    representacion = `representada legalmente por ${partes.join("; y por ")}`;
  } else {
    representacion = "representada legalmente según consta en su respectiva escritura de constitución";
  }

  const domicilioEmpresa = direccionEmpresa
    ? `, con domicilio comercial en ${direccionEmpresa}${comunaEmpresa ? `, comuna de ${comunaEmpresa}` : ""}`
    : "";
  const emailInstitucional = emailEmpresa ? `, correo electrónico institucional ${emailEmpresa}` : "";
  const domicilioCliente = direccionCliente ? `, con domicilio en ${direccionCliente}` : "";
  const telefonoContacto = telefonoCliente ? `, teléfono de contacto ${telefonoCliente}` : "";
  const representacionCliente = representanteCliente ? `, representado(a) legalmente por ${representanteCliente}` : "";

  return `En Santiago de Chile, comparecen: por una parte, ${razonSocial}, RUT ${rutEmpresa}${domicilioEmpresa}${emailInstitucional}, ${representacion} (en adelante, "La Productora"); y por otra parte, ${nombreCliente}, RUT ${
    rutCliente ?? "(pendiente de confirmar)"
  }${domicilioCliente}${telefonoContacto}${representacionCliente} (en adelante, "El Cliente"); quienes acuerdan celebrar el presente contrato de prestación de servicios bajo las siguientes cláusulas:`;
}

export default function ContratoPDF({ contrato, hitos, items, cotizacion: c, rutCliente, direccionCliente, telefonoCliente, representanteCliente, empresa, folio }: Props) {
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;
  const razonSocialProductora = empresa?.razonSocial ?? "Moiras Producciones";
  const rutProductora = empresa?.rut ?? "(pendiente)";
  const timbreUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/Timbre.png`;

  const fechaFormat = formatFechaEventoCorta(c.fecha_evento);
  const horarioFormat = formatHorarioEvento(c.hora_inicio, c.hora_termino);

  const fechaAceptacion = formatFechaHora(contrato.firmado_en);

  const clausulaComparecencia = construirClausulaComparecencia(
    razonSocialProductora,
    rutProductora,
    empresa?.direccion,
    empresa?.comuna,
    empresa?.email,
    empresa?.representantesLegales,
    `${c.nombre_cliente}${c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}`,
    rutCliente,
    direccionCliente,
    telefonoCliente,
    representanteCliente
  );

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={[styles.topBarEscape, { backgroundColor: brandColor }]} fixed />

        <View style={styles.pageBody}>
          <View style={styles.contenidoFlujo}>
            <View style={styles.headerRow}>
              <View>
                {/* eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf/renderer, no es un <img> HTML */}
                <Image src={resolveLogoUrl(empresa)} style={styles.logo} />
                <Text style={styles.companyName}>{razonSocialProductora}</Text>
                <Text style={styles.companyInfo}>RUT: {rutProductora}</Text>
                <Text style={styles.companyInfo}>{empresa?.direccion || "Santiago, Chile"}</Text>
              </View>
              <View>
                <Text style={styles.folioText}>Contrato de Servicios N° {folio}</Text>
                <Text style={styles.folioMeta}>Versión {contrato.numero_version}</Text>
                <Text style={styles.folioMeta}>
                  Fecha de aceptación: {fechaAceptacion || "Pendiente de firma"}
                </Text>
              </View>
            </View>

            <View style={styles.titleBlock}>
              <Text style={styles.titleMain}>Contrato de Prestación de Servicios</Text>
              <Text style={styles.titleSub}>Producción de eventos y otros</Text>
            </View>

            <Text style={styles.p}>{clausulaComparecencia}</Text>
            <Text style={styles.p}>
              Vienen en celebrar el siguiente contrato de prestación de servicios, que se regirá por las
              cláusulas que a continuación se expresan.
            </Text>

            <Text style={styles.h2}>1. Objeto del contrato y alcance de los servicios</Text>
            <Text style={styles.p}>
              1.1 La Productora se obliga a prestar al Cliente los servicios de producción integral
              detallados en la cotización aprobada, para el evento tipo {c.tipo_evento}, a realizarse el día{" "}
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>{fechaFormat}</Text>, en el horario de{" "}
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>{horarioFormat}</Text>, en{" "}
              {c.lugar_evento}, según el detalle de servicios, equipamiento y condiciones técnicas que se
              adjunta como Anexo A — Ficha Técnica del Evento y forma parte integrante de este contrato.
            </Text>
            <Text style={styles.p}>
              1.2 El Anexo A detalla, según corresponda al servicio contratado: las etapas de planificación
              y coordinación; el diseño y escenografía (sujeto a aprobación previa y escrita del Cliente —
              cualquier cambio posterior a dicha aprobación podrá generar cargos adicionales por
              modificación operativa); y el equipamiento de producción audiovisual e infraestructura
              (sonido, pantallas, iluminación, cabina de DJ, efectos especiales y transmisión en vivo,
              cuando aplique).
            </Text>
            <Text style={styles.p}>
              1.3 Cláusula de exclusión expresa: cualquier servicio, equipamiento técnico, personal de
              staff, insumo o infraestructura que no se encuentre explícitamente listado en el Anexo A se
              entenderá como no incluido, sin obligación de la Productora de proveerlo. Todo servicio
              adicional deberá cotizarse y aprobarse por separado antes de su ejecución.
            </Text>

            <Text style={styles.h2}>Anexo A — Ficha Técnica del Evento</Text>
            <View style={pdfSharedStyles.tableHeader}>
              <Text style={styles.thDesc}>Descripción</Text>
              <Text style={styles.thCant}>Cant.</Text>
              <Text style={styles.thValue}>Precio unit.</Text>
              <Text style={styles.thValue}>Subtotal</Text>
            </View>
            {items.map((it) => (
              <View key={it.id} wrap={false} style={pdfSharedStyles.tableRow}>
                <Text style={styles.tdDescTitle}>{it.descripcion}</Text>
                <Text style={styles.tdCant}>{it.cantidad}</Text>
                <Text style={styles.tdValue}>{formatCLP(it.precio_unitario)}</Text>
                <Text style={styles.tdItemTotal}>{formatCLP(it.cantidad * it.precio_unitario)}</Text>
              </View>
            ))}
            <View style={styles.totalItemsRow}>
              <Text style={[styles.tdItemTotal, { color: PDF_COLORS.ink }]}>
                Total: {formatCLP(items.reduce((acc, it) => acc + it.cantidad * it.precio_unitario, 0))}
              </Text>
            </View>

            <Text style={styles.h2}>2. Precio y forma de pago</Text>
            <Text style={styles.p}>
              2.1 El precio total por los servicios contratados asciende a la suma de{" "}
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>{formatCLP(contrato.monto_total)}</Text> (IVA incluido).
              El pago se realizará conforme al siguiente calendario de hitos:
            </Text>

            <View style={pdfSharedStyles.tableHeader}>
              <Text style={styles.thDesc}>Hito de pago</Text>
              <Text style={styles.thValue}>Monto</Text>
              <Text style={styles.thValue}>Vencimiento</Text>
            </View>
            {hitos.map((h) => (
              <View key={h.id} wrap={false} style={pdfSharedStyles.tableRow}>
                <Text style={styles.tdDescTitle}>{h.descripcion}</Text>
                <Text style={[styles.tdValue, { color: PDF_COLORS.ink, fontWeight: 700 }]}>{formatCLP(h.monto)}</Text>
                <Text style={styles.tdValue}>
                  {h.fecha_vencimiento ? formatDate(h.fecha_vencimiento) : "Al firmar"}
                </Text>
              </View>
            ))}

            <Text style={[styles.p, { marginTop: 12 }]}>
              2.2 El anticipo de reserva bloquea la fecha en el calendario técnico de la Productora y tiene
              el carácter de indemnización de perjuicios preestablecida en caso de desistimiento del
              Cliente conforme a la cláusula 5; por lo tanto, no es reembolsable bajo ningún supuesto salvo
              lo dispuesto en la cláusula 6 (fuerza mayor).
            </Text>
            <Text style={styles.p}>
              2.3 El saldo final es exigible con un mínimo de 15 días corridos de anticipación a la fecha
              del evento. El no pago del saldo final dentro de ese plazo faculta a la Productora para
              suspender de inmediato el montaje técnico y para resolver este contrato por incumplimiento
              imputable al Cliente, reteniendo todo lo pagado a la fecha, sin perjuicio de las demás
              acciones legales que correspondan.
            </Text>
            <Text style={styles.p}>
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>2.4 Medios de pago: </Text>
              transferencia bancaria a nombre de {razonSocialProductora}, RUT {rutProductora}, a la(s)
              siguiente(s) cuenta(s): {formatCuentasBancarias(empresa?.cuentasBancarias ?? [])}, sin costo
              adicional. Si el Cliente opta por pagar mediante pasarelas de pago online (por ejemplo
              Webpay, Stripe o Flow), las comisiones de procesamiento de esa transacción serán de su
              exclusivo cargo y se adicionarán al monto facturado.
            </Text>
            <Text style={styles.p}>
              2.5 Morosidad: el atraso en el pago de cualquier hito devengará el interés máximo
              convencional permitido por la ley chilena para operaciones no reajustables, y facultará a la
              Productora para suspender el acceso del Cliente a los micrositios o planeadores digitales
              provistos para el evento, sin perjuicio de lo dispuesto en la cláusula 2.3.
            </Text>

            <Text style={styles.h2}>3. Obligaciones del Cliente</Text>
            <Text style={styles.p}>
              El Cliente se obliga a: (a) entregar oportunamente la información necesaria para la
              ejecución del evento (lista de invitados, restricciones alimentarias o de salud relevantes,
              requerimientos especiales, etc.); (b) permitir el acceso al lugar del evento en los horarios
              acordados para montaje, pruebas y desmontaje; (c) cumplir el calendario de pagos indicado en
              la cláusula 2; (d) cuando el evento se realice en un recinto de terceros, gestionar con dicho
              recinto un suministro eléctrico estabilizado adecuado para el equipamiento de la Productora
              o, en su defecto, contratar un grupo generador de respaldo con las especificaciones técnicas
              que la Productora le indique.
            </Text>

            <Text style={styles.h2}>4. Subcontratación y personal del evento</Text>
            <Text style={styles.p}>
              4.1 El Cliente autoriza expresamente a la Productora a contratar personal propio o externo
              bajo modalidad freelance (fotógrafos, DJs, técnicos de iluminación y sonido, personal de
              seguridad, coordinadores de campo, etc.) para la ejecución del evento.
            </Text>
            <Text style={styles.p}>
              4.2 Todo el personal destinado al evento depende exclusiva y laboralmente de la Productora o
              del subcontratista correspondiente. El Cliente queda totalmente exento de cualquier relación
              de subordinación, dependencia, obligación previsional o laboral con dicho personal. La
              Productora se obliga a mantener al Cliente indemne frente a cualquier reclamo o demanda de
              carácter laboral relacionada con ese personal.
            </Text>

            <Text style={styles.h2}>5. Política de cancelación y reprogramación</Text>
            <Text style={styles.p}>
              5.1 Cancelación por el Cliente: en caso de cancelación del evento por causas atribuibles al
              Cliente, se aplicará la siguiente retención sobre el anticipo y montos ya pagados:{" "}
              {contrato.politica_cancelacion_cliente || "Retención del 100% del anticipo de reserva."}
            </Text>
            <Text style={styles.p}>
              5.2 Inaplicabilidad del derecho de retracto: de conformidad con el artículo 3 bis letra b) de
              la Ley N° 19.496, el Cliente declara conocer y aceptar que, tratándose de un contrato de
              prestación de servicios de esparcimiento con fecha de ejecución específica, no aplica el
              derecho de retracto o desistimiento unilateral una vez firmado este contrato, siendo
              vinculante de inmediato.
            </Text>
            <Text style={styles.p}>
              5.3 Reprogramación: toda solicitud de cambio de fecha por parte del Cliente estará sujeta a
              la disponibilidad del calendario técnico de la Productora. El Cliente deberá asumir los
              costos de almacenamiento, las penalizaciones de proveedores subcontratados (recintos,
              banqueteras, etc.) y una tasa administrativa de reprogramación equivalente al 10% del valor
              total del contrato.
            </Text>

            <Text style={styles.h2}>6. Fuerza mayor o caso fortuito</Text>
            <Text style={styles.p}>
              6.1 Se entiende por fuerza mayor o caso fortuito, conforme al artículo 45 del Código Civil,
              todo evento imprevisto e imposible de resistir, incluyendo de forma enunciativa y no
              limitativa: terremotos, maremotos, condiciones climáticas extremas que impidan el montaje
              seguro de estructuras al aire libre, huelgas generales de transporte, epidemias o
              cuarentenas decretadas por la autoridad sanitaria, y la revocación, suspensión o no
              otorgamiento de permisos municipales o de seguridad civil necesarios para el evento por
              causas ajenas a la Productora.
            </Text>
            <Text style={styles.p}>
              6.2 Configurada una causa de fuerza mayor, las obligaciones de ambas partes se suspenderán
              temporalmente sin derecho a indemnización de perjuicios. Las partes acordarán de buena fe
              una nueva fecha dentro de los 12 meses siguientes. Si el evento se cancela definitivamente
              por esta causa, la Productora devolverá los montos recibidos, deduciendo los gastos ya
              ejecutados, viáticos incurridos, servicios de diseño ya entregados y las sumas retenidas por
              proveedores externos que no sean reembolsables.
            </Text>

            <Text style={styles.h2}>7. Responsabilidad técnica y del Cliente sobre el equipamiento</Text>
            <Text style={styles.p}>
              7.1 Infraestructura eléctrica: la Productora no será responsable por la interrupción total o
              parcial del evento ni por daños en su equipamiento cuando estos sean provocados por
              fluctuaciones de voltaje, caídas de fase o cortes en el suministro eléctrico provisto por el
              recinto, conforme a la obligación del Cliente indicada en la cláusula 3(d).
            </Text>
            <Text style={styles.p}>
              7.2 Daños al equipamiento por terceros: el Cliente responderá civil y solidariamente por
              cualquier pérdida, hurto, rotura o daño material que sufra el equipamiento de la Productora
              (cámaras, ópticas, luces, pantallas, sistemas de sonido, etc.) causado por conducta
              negligente o dolosa de sus invitados, asistentes, o del propio Cliente durante el evento. El
              Cliente se obliga a reembolsar el valor de reposición o reparación del equipo dañado dentro
              de los 5 días siguientes a la entrega de la cotización correspondiente.
            </Text>
            <Text style={styles.p}>
              7.3 Registro audiovisual: la responsabilidad de la Productora respecto del registro
              fotográfico y de video queda limitada cuando la falta de captura de hitos específicos de la
              pauta se deba a obstrucciones físicas de los invitados, condiciones de iluminación ajenas al
              control de la Productora, o alteraciones repentinas del cronograma por parte del Cliente.
            </Text>

            <Text style={styles.h2}>8. Propiedad intelectual y derechos de imagen</Text>
            <Text style={styles.p}>
              8.1 Conforme a la Ley N° 17.336 sobre Propiedad Intelectual, la Productora (y/o los
              fotógrafos, videógrafos o diseñadores subcontratados) mantiene de forma exclusiva los
              derechos morales y patrimoniales sobre todas las fotografías, videos, diseños escenográficos
              y elementos gráficos creados para el evento.
            </Text>
            <Text style={styles.p}>
              8.2 Se otorga al Cliente una licencia de uso personal, no comercial, no transferible e
              ilimitada en el tiempo, para reproducir y compartir las imágenes y videos del evento en
              entornos privados y redes sociales personales. Queda prohibida la venta, edición por
              terceros, alteración o uso comercial de dicho material sin autorización previa, expresa y
              por escrito de la Productora.
            </Text>
            <Text style={styles.p}>
              8.3 El Cliente autoriza de forma gratuita, expresa e irrevocable a la Productora a utilizar
              fragmentos del registro audiovisual y fotográfico del evento para su portafolio, sitio web
              institucional y campañas de marketing digital en redes sociales.
            </Text>

            <Text style={styles.h2}>9. Protección de datos personales</Text>
            <Text style={styles.p}>
              9.1 La Productora actúa como Responsable del Tratamiento de los datos personales que el
              Cliente le proporcione, y los utilizará únicamente para la cotización, facturación y
              ejecución logística del evento, conforme a su Política de Privacidad y a la Ley N° 21.719 de
              Protección de Datos Personales.
            </Text>
            <Text style={styles.p}>
              9.2 Cuando el evento contemple confirmación de asistencia (RSVP) con recopilación de
              nombres, correos, alergias o restricciones alimenticias de los invitados, el Cliente declara
              haber obtenido de forma lícita el consentimiento libre, específico e informado de sus
              invitados antes de proporcionar esos datos a la Productora. Esta información se clasifica
              como dato sensible y se procesará bajo medidas de seguridad reforzadas.
            </Text>
            <Text style={styles.p}>
              9.3 La Productora podrá compartir los listados de invitados y restricciones relevantes
              únicamente con los proveedores (banquetería, transporte, recintos, etc.) subcontratados para
              la ejecución del evento, bajo un acuerdo de tratamiento de datos personales (DPA) que
              garantice la confidencialidad de dicha información.
            </Text>
            <Text style={styles.p}>
              9.4 El Cliente y sus invitados pueden ejercer sus derechos de acceso, rectificación,
              supresión, oposición, portabilidad y bloqueo de sus datos personales escribiendo a{" "}
              {empresa?.email ?? "ventas@moirasproducciones.cl"}.
            </Text>

            <Text style={styles.h2}>10. Firma electrónica</Text>
            <Text style={styles.p}>
              10.1 Este contrato se suscribe mediante Firma Electrónica Simple (FES), conforme a la Ley N°
              19.799 sobre Documentos Electrónicos y Firma Electrónica.
            </Text>
            <Text style={styles.p}>
              10.2 El proceso de firma consiste en: (a) confirmación del RUT y datos de identificación del
              Cliente; (b) verificación de su identidad mediante un código de un solo uso (OTP) enviado al
              correo electrónico registrado para este contrato; (c) generación de un registro de auditoría
              que incluye la dirección IP, fecha y hora (timestamp) de la firma, y un hash criptográfico
              (SHA-256) del documento firmado, que garantiza su integridad e inalterabilidad posterior.
            </Text>
            <Text style={styles.p}>
              10.3 Las partes reconocen que la Firma Electrónica Simple así generada tiene el mismo valor
              probatorio que la firma manuscrita para los efectos de este contrato, tratándose de un
              acuerdo comercial de naturaleza privada.
            </Text>

            <Text style={styles.h2}>11. Ley aplicable y jurisdicción</Text>
            <Text style={styles.p}>
              11.1 Las partes se obligan a resolver de buena fe y mediante negociación directa cualquier
              diferencia o controversia antes de recurrir a instancias judiciales.
            </Text>
            <Text style={styles.p}>
              11.2 Este contrato se rige por las leyes de la República de Chile. Para todos los efectos
              legales y procesales derivados de este contrato, las partes fijan su domicilio en la ciudad
              de Santiago, prorrogando la competencia de forma exclusiva ante los Tribunales Ordinarios de
              Justicia de dicha jurisdicción.
            </Text>
          </View>

          <View wrap={false} style={[styles.firmasWrap, { marginTop: "auto" }]}>
            <View style={styles.signaturesContainer}>
              <View style={styles.signatureBox}>
                <View style={styles.signatureBoxTop}>
                  {contrato.hash_documento && contrato.estado === "firmado" && (
                    <View style={{ alignItems: "center" }}>
                      <Text style={[styles.firmaVerificadaTitulo, { color: brandColor }]}>✓ Firma verificada digitalmente</Text>
                      <Text style={styles.firmaVerificadaDato}>Email: {c.email || "(no registrado)"}</Text>
                      <Text style={styles.firmaVerificadaDato}>Hora: {fechaAceptacion || "(pendiente)"}</Text>
                      <Text style={styles.firmaVerificadaDato}>Código: {contrato.hash_documento.slice(0, 16).toUpperCase()}</Text>
                    </View>
                  )}
                </View>
                <View style={[styles.signatureLine, { borderTopColor: brandColor }]}>
                  <Text style={styles.signatureTitle}>El Cliente</Text>
                  <Text style={styles.signatureText}>{c.nombre_cliente}</Text>
                  <Text style={styles.signatureText}>RUT: {rutCliente ?? "_________________"}</Text>
                </View>
              </View>
              <View style={styles.signatureBox}>
                <View style={styles.signatureBoxTop}>
                  {/* eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf/renderer, no es un <img> HTML */}
                  <Image src={timbreUrl} style={styles.timbre} />
                </View>
                <View style={[styles.signatureLine, { borderTopColor: brandColor }]}>
                  <Text style={styles.signatureTitle}>La Productora</Text>
                  <Text style={styles.signatureText}>{razonSocialProductora}</Text>
                  <Text style={styles.signatureText}>RUT: {rutProductora}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        <PdfFooter
          fixed
          showPageNumbers
          texto={`${razonSocialProductora}  ·  ventas@moirasproducciones.cl`}
        />
      </Page>
    </Document>
  );
}
