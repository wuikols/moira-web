import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Image
} from "@react-pdf/renderer";
import type { Cotizacion } from "@/types";
import type { DatosEmpresa } from "@/lib/config-sitio";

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
  },
  topBar: {
    height: 8,
    width: "100%",
  },
  container: {
    padding: 48,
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
    fontSize: 28,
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
  table: {
    marginBottom: 32,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 2,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 8,
  },
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase" },
  thValue: { flex: 1, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase", textAlign: "right" },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingVertical: 12,
  },
  tdDesc: { flex: 2, fontSize: 9, fontWeight: 700, color: "#0F172A" },
  tdValue: { flex: 1, fontSize: 9, color: "#475569", textAlign: "right" },
  bottomSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
  },
  termsBlock: {
    flex: 1.2,
    paddingRight: 32,
  },
  termsHeading: {
    fontSize: 9,
    fontWeight: 700,
    color: "#0F172A",
    marginBottom: 8,
  },
  termItem: {
    fontSize: 9,
    color: "#64748B",
    marginBottom: 4,
    lineHeight: 1.5,
  },
  totalsBlock: {
    flex: 0.8,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  finalTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 4,
  },
  finalTotalLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: "#0F172A",
  },
  finalTotalValue: {
    fontSize: 18,
    fontWeight: 700,
  },
  totalsSubtext: {
    fontSize: 8,
    color: "#64748B",
    textAlign: "right",
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  footerDivider: {
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginBottom: 20,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: {
    fontSize: 9,
    color: "#64748B",
  }
});

export default function CotizacionPDF({ cotizacion: c, empresa }: { cotizacion: Cotizacion; empresa?: DatosEmpresa }) {
  const brandColor = empresa?.colores?.primary || "#3B82F6";
  const folioSolicitud = c.id.split('-').join('').slice(0, 8).toUpperCase();
  
  const razonSocial = empresa?.razonSocial || "Moiras Producciones";
  const direccion = empresa?.direccion || "Santiago, Chile";
  
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const logoPath = empresa?.logoUrl || "/images/Logo PNG.png";
  const logo = logoPath.startsWith("http") ? logoPath : `${baseUrl}${logoPath.replace(/ /g, "%20")}`;

  const totalFormatted = c.monto_cotizado 
    ? new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(c.monto_cotizado)
    : "$0";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Franja decorativa superior */}
        <View style={[styles.topBar, { backgroundColor: brandColor }]} />

        <View style={styles.container}>
          {/* Cabecera */}
          <View style={styles.header}>
            <View>
              <View style={styles.logoContainer}>
                {logo ? (
                  <Image src={logo} style={styles.logoImage} />
                ) : (
                  <Text style={styles.companyName}>{razonSocial}</Text>
                )}
              </View>
              <Text style={styles.companyInfo}>{razonSocial}</Text>
              <Text style={styles.companyInfo}>{direccion}</Text>
              <Text style={styles.companyInfo}>ventas@moirasproducciones.cl</Text>
            </View>
            <View style={styles.docTitleBlock}>
              <Text style={styles.docTitle}>Cotización</Text>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Nº Documento:</Text>
                <Text style={styles.docMetaValue}>#{folioSolicitud}</Text>
              </View>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Fecha:</Text>
                <Text style={styles.docMetaValue}>{c.fecha_evento}</Text>
              </View>
            </View>
          </View>

          {/* Grid de Información */}
          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Preparado para:</Text>
              <Text style={styles.infoTextBold}>
                {c.nombre_cliente} {c.nombre_pareja ? `& ${c.nombre_pareja}` : ""}
              </Text>
              <Text style={styles.infoText}>{c.email}</Text>
              <Text style={styles.infoText}>{c.telefono}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Detalles del Evento:</Text>
              <Text style={styles.infoTextBold}>{c.tipo_evento}</Text>
              <Text style={styles.infoText}>Lugar: {c.lugar_evento}</Text>
              <Text style={styles.infoText}>Región: {c.region}</Text>
              <Text style={styles.infoText}>Invitados: {c.num_invitados}</Text>
            </View>
          </View>

          {/* Servicios (Tabla simplificada para cotización básica) */}
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={styles.thDesc}>Descripción del Servicio</Text>
              <Text style={styles.thValue}>Detalle</Text>
            </View>
            {c.servicios?.map((s: string, idx: number) => (
              <View key={idx} style={styles.tableRow}>
                <Text style={styles.tdDesc}>• {s}</Text>
                <Text style={styles.tdValue}>Incluido</Text>
              </View>
            ))}
          </View>

          {/* Inferior: Notas y Totales */}
          <View style={styles.bottomSection}>
            <View style={styles.termsBlock}>
              <Text style={styles.termsHeading}>Notas y Condiciones</Text>
              {c.notas_internas ? (
                <Text style={styles.termItem}>{c.notas_internas}</Text>
              ) : (
                <>
                  <Text style={styles.termItem}>• Los valores expresados están en Pesos Chilenos (CLP).</Text>
                  <Text style={styles.termItem}>• Esta cotización es referencial y está sujeta a confirmación.</Text>
                </>
              )}
            </View>
            <View style={styles.totalsBlock}>
              <View style={styles.finalTotalRow}>
                <Text style={styles.finalTotalLabel}>Inversión Total</Text>
                <Text style={[styles.finalTotalValue, { color: brandColor }]}>{totalFormatted}</Text>
              </View>
              <Text style={styles.totalsSubtext}>*Valores sujetos a disponibilidad al momento de reservar.</Text>
            </View>
          </View>

          <View style={styles.footerDivider} />
          
          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Preguntas? Llámanos o escríbenos a ventas@moirasproducciones.cl</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
