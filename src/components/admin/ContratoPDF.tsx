import { Document, Page, Text, View, StyleSheet, Font, Image } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { Contrato, ContratoHito } from "@/types";

Font.register({
  family: 'Inter',
  fonts: [
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-regular.ttf', fontWeight: 400 },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-italic.ttf', fontWeight: 400, fontStyle: 'italic' },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-600.ttf', fontWeight: 600 },
    { src: 'https://cdn.jsdelivr.net/npm/open-sans-all@0.1.3/fonts/open-sans-700.ttf', fontWeight: 700 }
  ]
});

const styles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    fontFamily: "Inter",
    color: "#1E293B",
    paddingBottom: 60, // para el footer
  },
  topBar: {
    height: 8,
    width: "100%",
  },
  container: {
    paddingTop: 40,
    paddingHorizontal: 48,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 12,
  },
  logoImage: {
    width: 140,
    height: 45,
    objectFit: "contain",
  },
  companyName: {
    fontSize: 20,
    fontWeight: 700,
    color: "#0F172A",
    marginBottom: 4,
  },
  companyInfo: {
    fontSize: 9,
    color: "#64748B",
    lineHeight: 1.5,
  },
  docTitleBlock: {
    alignItems: "flex-end",
  },
  docTitle: {
    fontSize: 24,
    fontWeight: 700,
    color: "#E2E8F0",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
  },
  docMetaLine: {
    flexDirection: "row",
    marginBottom: 4,
  },
  docMetaLabel: {
    fontSize: 9,
    fontWeight: 600,
    color: "#475569",
    marginRight: 4,
  },
  docMetaValue: {
    fontSize: 9,
    color: "#475569",
  },
  infoGrid: {
    flexDirection: "row",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    marginBottom: 32,
  },
  infoCol: {
    flex: 1,
  },
  infoHeading: {
    fontSize: 8,
    fontWeight: 700,
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 10,
  },
  infoTextBold: {
    fontSize: 11,
    fontWeight: 700,
    color: "#0F172A",
    marginBottom: 4,
  },
  infoText: {
    fontSize: 9,
    color: "#475569",
    marginBottom: 4,
  },
  h2: {
    fontSize: 11,
    fontWeight: 700,
    color: "#0F172A",
    marginTop: 16,
    marginBottom: 8,
  },
  p: { 
    fontSize: 9, 
    lineHeight: 1.6, 
    marginBottom: 8, 
    textAlign: "justify", 
    color: "#475569" 
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 2,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 8,
    marginTop: 8,
  },
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase" },
  thValue: { flex: 1, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase", textAlign: "right" },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingVertical: 10,
  },
  tdDescTitle: { flex: 2, fontSize: 9, fontWeight: 700, color: "#0F172A" },
  tdValue: { flex: 1, fontSize: 9, color: "#475569", textAlign: "right" },
  
  signaturesContainer: {
    flexDirection: "row",
    marginTop: 48,
    justifyContent: "space-between",
    marginBottom: 20,
  },
  signatureBox: {
    width: "45%",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 150,
  },
  signatureLine: {
    borderTopWidth: 2,
    borderTopColor: "#E2E8F0",
    width: "100%",
    paddingTop: 12,
    alignItems: "center",
  },
  signatureDataText: {
    fontSize: 7,
    color: "#64748B",
    marginBottom: 2,
    textAlign: "center",
  },
  signatureTitle: {
    fontWeight: 700,
    fontSize: 9,
    color: "#0F172A",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  signatureText: {
    fontSize: 9,
    color: "#475569",
    marginBottom: 2,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 48,
    right: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  footerText: {
    fontSize: 8,
    color: "#64748B",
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

export default function ContratoPDF({ contrato, hitos, cotizacion: c, rutCliente, empresa }: Props) {
  const brandColor = empresa?.colores?.primary || "#3B82F6";
  const razonSocialProductora = empresa?.razonSocial ?? process.env.PRODUCTORA_RAZON_SOCIAL ?? "Moiras Producciones";
  const rutProductora = empresa?.rut ?? process.env.PRODUCTORA_RUT ?? "(pendiente)";
  const direccion = empresa?.direccion || "Santiago, Chile";
  
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const logoPath = empresa?.logoUrl || "/images/Logo PNG.png";
  const logo = logoPath.startsWith("http") ? logoPath : `${baseUrl}${logoPath.replace(/ /g, "%20")}`;

  let fechaFormat = c.fecha_evento;
  let horaFormat = "A confirmar";
  try {
    const d = new Date(c.fecha_evento);
    if (!isNaN(d.getTime())) {
      fechaFormat = d.toLocaleDateString("es-CL", { timeZone: "America/Santiago" });
      horaFormat = d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", timeZone: "America/Santiago" });
    }
  } catch (e) {}

  const dNow = new Date();
  const mes = (dNow.getMonth() + 1).toString().padStart(2, '0');
  const anio = dNow.getFullYear().toString();
  const folioCorto = contrato.token ? contrato.token.slice(0,6).toUpperCase() : "001";
  const folioContrato = `${mes}${anio}${folioCorto}`;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={[styles.topBar, { backgroundColor: brandColor }]} fixed />

        <View style={styles.container}>
          <View style={styles.header}>
            <View>
              <View style={styles.logoContainer}>
                {logo ? (
                  <Image src={logo} style={styles.logoImage} />
                ) : (
                  <Text style={styles.companyName}>{razonSocialProductora}</Text>
                )}
              </View>
              <Text style={styles.companyInfo}>{razonSocialProductora}</Text>
              <Text style={styles.companyInfo}>RUT: {rutProductora}</Text>
              <Text style={styles.companyInfo}>{direccion}</Text>
            </View>
            <View style={styles.docTitleBlock}>
              <Text style={styles.docTitle}>Contrato</Text>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Nº Documento:</Text>
                <Text style={styles.docMetaValue}>#{folioContrato}</Text>
              </View>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Versión:</Text>
                <Text style={styles.docMetaValue}>v{contrato.numero_version}</Text>
              </View>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Contratante:</Text>
              <Text style={styles.infoTextBold}>
                {c.nombre_cliente} {c.nombre_pareja ? `& ${c.nombre_pareja}` : ""}
              </Text>
              <Text style={styles.infoText}>RUT: {rutCliente ?? "(pendiente de confirmar)"}</Text>
              <Text style={styles.infoText}>{c.email}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Proveedor (La Productora):</Text>
              <Text style={styles.infoTextBold}>{razonSocialProductora}</Text>
              <Text style={styles.infoText}>RUT: {rutProductora}</Text>
            </View>
          </View>

          <Text style={styles.p}>
            En Santiago de Chile, se acuerda el presente contrato de prestación de servicios bajo las siguientes cláusulas entre las partes mencionadas.
          </Text>

          <Text style={styles.h2}>PRIMERO: Objeto del contrato y Detalles del Evento</Text>
          <Text style={styles.p}>
            La Productora se obliga a prestar al Cliente los servicios de producción y organización detallados 
            en la propuesta comercial aprobada para el evento tipo {c.tipo_evento}. 
            El evento se realizará en la fecha <Text style={{ color: "#0F172A", fontWeight: 700 }}>{fechaFormat}</Text> a las 
            <Text style={{ color: "#0F172A", fontWeight: 700 }}> {horaFormat} horas</Text>, en el recinto ubicado en {c.lugar_evento}.
          </Text>

          <Text style={styles.h2}>SEGUNDO: Precio y Forma de Pago</Text>
          <Text style={styles.p}>
            El precio total por los servicios contratados asciende a la suma de <Text style={{ color: "#0F172A", fontWeight: 700 }}>{formatCLP(contrato.monto_total)}</Text> (IVA incluido). 
            El pago se realizará conforme al siguiente calendario de hitos:
          </Text>
          
          <View style={styles.tableHeader}>
            <Text style={styles.thDesc}>Hito de Pago</Text>
            <Text style={styles.thValue}>Monto</Text>
            <Text style={styles.thValue}>Vencimiento</Text>
          </View>
          {hitos.map((h) => (
            <View key={h.id} style={styles.tableRow}>
              <Text style={styles.tdDescTitle}>{h.descripcion}</Text>
              <Text style={[styles.tdValue, { color: "#0F172A", fontWeight: 700 }]}>{formatCLP(h.monto)}</Text>
              <Text style={styles.tdValue}>
                {h.fecha_vencimiento ? formatDate(h.fecha_vencimiento) : "Al firmar"}
              </Text>
            </View>
          ))}
          
          <Text style={[styles.p, { marginTop: 12 }]}>
            <Text style={{ color: "#0F172A", fontWeight: 700 }}>Métodos de pago aceptados:</Text> Transferencia bancaria a la cuenta de Mayar Solutions Spa, 
            RUT: 77.796.206-K, Banco Santander, Cuenta Corriente: 0-000-9225164-0, Correo electrónico: transferencias@moirasproducciones.cl. 
            Asimismo, el Cliente podrá optar por realizar el pago mediante enlace de pago digital (Transbank, Mercado Pago, Getnet) 
            sujeto a la disponibilidad y recargos aplicables por las respectivas plataformas.
          </Text>

          <Text style={styles.h2}>TERCERO: Obligaciones y Exclusiones</Text>
          <Text style={styles.p}>
            La Productora se compromete a ejecutar los servicios descritos en la cotización anexa con profesionalismo y altos estándares de calidad. 
            Cualquier solicitud o servicio adicional no contemplado originalmente en la propuesta aprobada deberá ser cotizado de forma anexa.
          </Text>

          <Text style={styles.h2}>CUARTO: Cláusula de Incumplimiento y Cancelación</Text>
          <Text style={styles.p}>
            En caso de cancelación unilateral del evento por parte del Cliente, aplicarán las siguientes retenciones por concepto de indemnización: 
            {contrato.politica_cancelacion_cliente || "Retención del abono inicial en su totalidad."} 
            Ninguna de las partes será responsable en caso de fuerza mayor o caso fortuito debidamente acreditado.
          </Text>

          <Text style={styles.h2}>QUINTO: Jurisdicción y Validez</Text>
          <Text style={styles.p}>
            Para todos los efectos legales derivados del presente contrato, las partes fijan su domicilio en la ciudad y comuna de Santiago de Chile, 
            sometiéndose a la jurisdicción de sus Tribunales Ordinarios de Justicia. Este contrato se suscribe mediante firma electrónica, 
            conforme a la Ley N° 19.799.
          </Text>

          <View style={styles.signaturesContainer}>
            <View style={styles.signatureBox}>
              {contrato.hash_documento && contrato.estado === "firmado" ? (
                <View style={{ marginBottom: 20 }}>
                  <Text style={styles.signatureDataText}>Firma verificada digitalmente</Text>
                  <Text style={styles.signatureDataText}>Email: {c.email || "(no registrado)"}</Text>
                  <Text style={styles.signatureDataText}>Hora: {new Date(contrato.firmado_en || "").toLocaleString("es-CL")}</Text>
                  <Text style={styles.signatureDataText}>Log Interno Registrado</Text>
                </View>
              ) : (
                <View style={{ flex: 1 }} />
              )}
              <View style={[styles.signatureLine, { borderTopColor: brandColor }]}>
                <Text style={styles.signatureTitle}>El Cliente</Text>
                <Text style={styles.signatureText}>{c.nombre_cliente}</Text>
                <Text style={styles.signatureText}>RUT: {rutCliente ?? "_________________"}</Text>
              </View>
            </View>
            <View style={styles.signatureBox}>
              <View style={{ marginBottom: 20, alignItems: "center" }}>
                <Text style={[styles.signatureDataText, { fontWeight: 700, color: brandColor, textTransform: "uppercase" }]}>SELLO MOIRAS PRODUCCIONES</Text>
              </View>
              <View style={[styles.signatureLine, { borderTopColor: brandColor }]}>
                <Text style={styles.signatureTitle}>La Productora</Text>
                <Text style={styles.signatureText}>{razonSocialProductora}</Text>
                <Text style={styles.signatureText}>RUT: {rutProductora}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>Moiras Producciones  ·  ventas@moirasproducciones.cl</Text>
          <Text style={styles.footerText} render={({ pageNumber, totalPages }) => (
            `Página ${pageNumber} de ${totalPages}`
          )} />
        </View>
      </Page>
    </Document>
  );
}
