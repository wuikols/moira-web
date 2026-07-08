import { Document, Page, Text, View, StyleSheet, Font, Image } from "@react-pdf/renderer";
import { formatCLP } from "@/lib/utils";
import type { Propuesta, PropuestaItem } from "@/types";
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
  thCant: { flex: 0.5, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase", textAlign: "center" },
  thPrecio: { flex: 1, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase", textAlign: "right" },
  thTotal: { flex: 1, fontSize: 8, fontWeight: 700, color: "#64748B", textTransform: "uppercase", textAlign: "right" },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    paddingVertical: 12,
  },
  tdDescTitle: { fontSize: 9, fontWeight: 700, color: "#0F172A" },
  tdCant: { 
    fontSize: 9, 
    color: "#334155",
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: "center",
  },
  tdPrecio: { fontSize: 9, color: "#475569", textAlign: "right" },
  tdTotal: { fontSize: 9, fontWeight: 700, color: "#0F172A", textAlign: "right" },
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

interface Props {
  propuesta: Propuesta;
  items: PropuestaItem[];
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
  };
  empresa?: DatosEmpresa;
}

export default function PropuestaPDF({ propuesta, items, cotizacion: c, empresa }: Props) {
  const brandColor = empresa?.colores?.primary || "#3B82F6";
  const razonSocial = empresa?.razonSocial || "Moiras Producciones";
  const direccion = empresa?.direccion || "Santiago, Chile";
  
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const logoPath = empresa?.logoUrl || "/images/Logo PNG.png";
  const logo = logoPath.startsWith("http") ? logoPath : `${baseUrl}${logoPath.replace(/ /g, "%20")}`;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={[styles.topBar, { backgroundColor: brandColor }]} />

        <View style={styles.container}>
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
              <Text style={styles.docTitle}>Propuesta</Text>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Versión:</Text>
                <Text style={styles.docMetaValue}>v{propuesta.numero_version}</Text>
              </View>
              <View style={styles.docMetaLine}>
                <Text style={styles.docMetaLabel}>Fecha Evento:</Text>
                <Text style={styles.docMetaValue}>{c.fecha_evento}</Text>
              </View>
            </View>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Preparado para:</Text>
              <Text style={styles.infoTextBold}>
                {c.nombre_cliente} {c.nombre_pareja ? `& ${c.nombre_pareja}` : ""}
              </Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoHeading}>Tipo de Evento:</Text>
              <Text style={styles.infoTextBold}>{c.tipo_evento}</Text>
            </View>
          </View>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={styles.thDesc}>Descripción del Servicio / Producto</Text>
              <Text style={styles.thCant}>Cant.</Text>
              <Text style={styles.thPrecio}>Precio Unit.</Text>
              <Text style={styles.thTotal}>Total</Text>
            </View>
            {items.map((it) => (
              <View key={it.id} style={styles.tableRow}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tdDescTitle}>{it.descripcion}</Text>
                </View>
                <View style={{ flex: 0.5, alignItems: "center", justifyContent: "center" }}>
                  <Text style={styles.tdCant}>{it.cantidad}</Text>
                </View>
                <Text style={styles.tdPrecio}>{formatCLP(it.precio_unitario)}</Text>
                <Text style={styles.tdTotal}>{formatCLP(it.cantidad * it.precio_unitario)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.bottomSection}>
            <View style={styles.termsBlock}>
              <Text style={styles.termsHeading}>Términos y Condiciones</Text>
              <Text style={styles.termItem}>• Esta propuesta tiene una vigencia de 15 días.</Text>
              <Text style={styles.termItem}>• Los valores expresados están en Pesos Chilenos (CLP).</Text>
              {propuesta.mensaje_cliente && (
                <Text style={[styles.termItem, { marginTop: 8, fontStyle: "italic" }]}>
                  {propuesta.mensaje_cliente}
                </Text>
              )}
            </View>
            <View style={styles.totalsBlock}>
              <View style={styles.finalTotalRow}>
                <Text style={styles.finalTotalLabel}>Total a Pagar</Text>
                <Text style={[styles.finalTotalValue, { color: brandColor }]}>
                  {formatCLP(propuesta.monto_total)}
                </Text>
              </View>
              <Text style={styles.totalsSubtext}>*Los precios mostrados ya incluyen IVA si aplica.</Text>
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
