import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { Contrato, ContratoHito } from "@/types";
import { PdfFooter, pdfSharedStyles, PDF_COLORS, resolveLogoUrl } from "./pdf/PdfBrand";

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
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
    lugar_evento: string;
    email?: string;
  };
  rutCliente?: string;
  empresa?: DatosEmpresa;
}

function formatFechaHora(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("es-CL");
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
  representantes: DatosEmpresa["representantesLegales"] | undefined,
  nombreCliente: string,
  rutCliente?: string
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

  return `En Santiago de Chile, comparecen: por una parte, ${razonSocial}, RUT ${rutEmpresa}, ${representacion} (en adelante, "La Productora"); y por otra parte, ${nombreCliente}, RUT ${
    rutCliente ?? "(pendiente de confirmar)"
  } (en adelante, "El Cliente"); quienes acuerdan celebrar el presente contrato de prestación de servicios bajo las siguientes cláusulas:`;
}

export default function ContratoPDF({ contrato, hitos, cotizacion: c, rutCliente, empresa }: Props) {
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;
  const razonSocialProductora = empresa?.razonSocial ?? "Moiras Producciones";
  const rutProductora = empresa?.rut ?? "(pendiente)";
  const timbreUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/Timbre.png`;

  let fechaFormat = c.fecha_evento;
  let horaFormat = "A confirmar";
  try {
    const d = new Date(c.fecha_evento);
    if (!isNaN(d.getTime())) {
      fechaFormat = d.toLocaleDateString("es-CL", { timeZone: "America/Santiago" });
      horaFormat = d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", timeZone: "America/Santiago" });
    }
  } catch {
    // fecha_evento no es un ISO parseable, se usa el valor crudo
  }

  const dNow = new Date();
  const mes = (dNow.getMonth() + 1).toString().padStart(2, '0');
  const anio = dNow.getFullYear().toString();
  const folioCorto = contrato.token ? contrato.token.slice(0, 6).toUpperCase() : "001";
  const folioContrato = `${mes}${anio}${folioCorto}`;

  const fechaAceptacion = formatFechaHora(contrato.firmado_en);

  const clausulaComparecencia = construirClausulaComparecencia(
    razonSocialProductora,
    rutProductora,
    empresa?.representantesLegales,
    `${c.nombre_cliente}${c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}`,
    rutCliente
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
                <Text style={styles.folioText}>Contrato de Servicios N° {folioContrato}</Text>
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

            <Text style={styles.h2}>PRIMERO: Objeto del contrato y detalles del evento</Text>
            <Text style={styles.p}>
              La Productora se obliga a prestar al Cliente los servicios de producción y organización detallados
              en la cotización aprobada para el evento tipo {c.tipo_evento}.
              El evento se realizará en la fecha <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>{fechaFormat}</Text> a las
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}> {horaFormat} horas</Text>, en el recinto ubicado en {c.lugar_evento}.
            </Text>

            <Text style={styles.h2}>SEGUNDO: Precio y forma de pago</Text>
            <Text style={styles.p}>
              El precio total por los servicios contratados asciende a la suma de <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>{formatCLP(contrato.monto_total)}</Text> (IVA incluido).
              El pago se realizará conforme al siguiente calendario de hitos:
            </Text>

            <View style={pdfSharedStyles.tableHeader}>
              <Text style={styles.thDesc}>Hito de pago</Text>
              <Text style={styles.thValue}>Monto</Text>
              <Text style={styles.thValue}>Vencimiento</Text>
            </View>
            {hitos.map((h) => (
              <View key={h.id} style={pdfSharedStyles.tableRow}>
                <Text style={styles.tdDescTitle}>{h.descripcion}</Text>
                <Text style={[styles.tdValue, { color: PDF_COLORS.ink, fontWeight: 700 }]}>{formatCLP(h.monto)}</Text>
                <Text style={styles.tdValue}>
                  {h.fecha_vencimiento ? formatDate(h.fecha_vencimiento) : "Al firmar"}
                </Text>
              </View>
            ))}

            <Text style={[styles.p, { marginTop: 12 }]}>
              <Text style={{ color: PDF_COLORS.ink, fontWeight: 700 }}>Métodos de pago aceptados:</Text> Transferencia bancaria a la cuenta de Mayar Solutions Spa,
              RUT: 77.796.206-K, Banco Santander, Cuenta Corriente: 0-000-9225164-0, Correo electrónico: transferencias@moirasproducciones.cl.
              Asimismo, el Cliente podrá optar por realizar el pago mediante enlace de pago digital (Transbank, Mercado Pago, Getnet)
              sujeto a la disponibilidad y recargos aplicables por las respectivas plataformas.
            </Text>

            <Text style={styles.h2}>TERCERO: Obligaciones y exclusiones</Text>
            <Text style={styles.p}>
              La Productora se compromete a ejecutar los servicios descritos en la cotización anexa con profesionalismo y altos estándares de calidad.
              Cualquier solicitud o servicio adicional no contemplado originalmente en la cotización aprobada deberá ser cotizado de forma anexa.
            </Text>

            <Text style={styles.h2}>CUARTO: Cláusula de incumplimiento y cancelación</Text>
            <Text style={styles.p}>
              En caso de cancelación unilateral del evento por parte del Cliente, aplicarán las siguientes retenciones por concepto de indemnización:
              {" "}{contrato.politica_cancelacion_cliente || "Retención del abono inicial en su totalidad."}
              {" "}Ninguna de las partes será responsable en caso de fuerza mayor o caso fortuito debidamente acreditado.
            </Text>

            <Text style={styles.h2}>QUINTO: Jurisdicción y validez</Text>
            <Text style={styles.p}>
              Para todos los efectos legales derivados del presente contrato, las partes fijan su domicilio en la ciudad y comuna de Santiago de Chile,
              sometiéndose a la jurisdicción de sus Tribunales Ordinarios de Justicia. Este contrato se suscribe mediante firma electrónica,
              conforme a la Ley N° 19.799.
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
