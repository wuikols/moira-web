import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { OrdenCompra, OcItem } from "@/types";
import { PdfDocHeader, PdfFooter, PdfTotalsIva, pdfSharedStyles, PDF_COLORS } from "./pdf/PdfBrand";

const styles = StyleSheet.create({
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase" },
  thCant: { flex: 0.5, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "center" },
  thPrecio: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  thTotal: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  tdDescTitle: { fontSize: 9.5, fontWeight: 700, color: PDF_COLORS.ink },
  tdPrecio: { flex: 1, fontSize: 9, color: PDF_COLORS.muted, textAlign: "right" },
  tdTotal: { flex: 1, fontSize: 9, fontWeight: 700, color: PDF_COLORS.ink, textAlign: "right" },
  bottomSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  termsBlock: { flex: 1.2, paddingRight: 28 },
  termsHeading: { fontSize: 9, fontWeight: 700, color: PDF_COLORS.ink, marginBottom: 8 },
  termItem: { fontSize: 8.5, color: PDF_COLORS.mutedLight, marginBottom: 4, lineHeight: 1.5 },
  estadoBanner: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
    alignItems: "center",
  },
  estadoBannerTexto: {
    fontSize: 9,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    textAlign: "center",
  },
});

interface ProveedorInfo {
  nombre: string;
  rut?: string;
  contacto_nombre?: string;
  email?: string;
  telefonos?: string[];
  direccion?: string;
}

interface Props {
  oc: OrdenCompra;
  items: OcItem[];
  proveedor: ProveedorInfo;
  empresa?: DatosEmpresa;
  folio: string;
}

export default function OrdenCompraPDF({ oc, items, proveedor, empresa, folio }: Props) {
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;
  const razonSocialProductora = empresa?.razonSocial ?? "Moiras Producciones";
  const cancelada = oc.estado === "cancelada";

  return (
    <Document>
      <Page size="A4" style={pdfSharedStyles.page}>
        <View style={[pdfSharedStyles.topBar, { backgroundColor: brandColor }]} />

        <View style={pdfSharedStyles.container}>
          <PdfDocHeader
            empresa={empresa}
            tipoDocumento="Orden de Compra"
            folio={folio}
            accentColor={PDF_COLORS.danger}
            metaRows={[
              { label: "Emisión", value: oc.enviada_en ? formatDate(oc.enviada_en) : formatDate(new Date().toISOString()) },
              { label: "Estado", value: oc.estado.charAt(0).toUpperCase() + oc.estado.slice(1) },
            ]}
          />

          {cancelada && (
            <View style={[styles.estadoBanner, { borderColor: PDF_COLORS.danger, backgroundColor: "#FEF2F2" }]}>
              <Text style={[styles.estadoBannerTexto, { color: PDF_COLORS.danger }]}>
                Orden de compra cancelada
              </Text>
            </View>
          )}

          <View style={pdfSharedStyles.infoGrid3}>
            <View style={pdfSharedStyles.infoCol3}>
              <Text style={pdfSharedStyles.infoHeading}>Proveedor</Text>
              <Text style={pdfSharedStyles.infoTextBold}>{proveedor.nombre}</Text>
              {proveedor.rut && <Text style={pdfSharedStyles.infoText}>RUT: {proveedor.rut}</Text>}
              {proveedor.direccion && <Text style={pdfSharedStyles.infoText}>{proveedor.direccion}</Text>}
            </View>
            <View style={pdfSharedStyles.infoCol3}>
              <Text style={pdfSharedStyles.infoHeading}>Contacto</Text>
              {proveedor.contacto_nombre && <Text style={pdfSharedStyles.infoText}>Atención a: {proveedor.contacto_nombre}</Text>}
              {proveedor.email && <Text style={pdfSharedStyles.infoText}>Correo: {proveedor.email}</Text>}
              {proveedor.telefonos && proveedor.telefonos.length > 0 && (
                <Text style={pdfSharedStyles.infoText}>Teléfono: {proveedor.telefonos.join(" / ")}</Text>
              )}
            </View>
            <View style={pdfSharedStyles.infoCol3}>
              <Text style={pdfSharedStyles.infoHeading}>Solicitante</Text>
              <Text style={pdfSharedStyles.infoTextBold}>{razonSocialProductora}</Text>
              <Text style={pdfSharedStyles.infoText}>Encarga los servicios detallados a continuación conforme a los términos establecidos.</Text>
            </View>
          </View>

          <View style={pdfSharedStyles.table}>
            <View style={pdfSharedStyles.tableHeader}>
              <Text style={styles.thDesc}>Descripción del servicio / producto</Text>
              <Text style={styles.thCant}>Cant.</Text>
              <Text style={styles.thPrecio}>Precio unit.</Text>
              <Text style={styles.thTotal}>Total</Text>
            </View>
            {items.map((it) => (
              <View key={it.id} wrap={false} style={pdfSharedStyles.tableRow}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tdDescTitle}>{it.descripcion}</Text>
                </View>
                <View style={{ flex: 0.5, alignItems: "center", justifyContent: "center" }}>
                  <Text style={pdfSharedStyles.qtyBadge}>{it.cantidad}</Text>
                </View>
                <Text style={styles.tdPrecio}>{formatCLP(it.precio_unitario)}</Text>
                <Text style={styles.tdTotal}>{formatCLP(it.cantidad * it.precio_unitario)}</Text>
              </View>
            ))}
          </View>

          <View style={styles.bottomSection}>
            <View style={styles.termsBlock}>
              <Text style={styles.termsHeading}>Términos y condiciones</Text>
              {oc.cronograma_acceso && (
                <Text style={styles.termItem}>• Acceso: {oc.cronograma_acceso}</Text>
              )}
              {oc.clausula_penalizacion && (
                <Text style={styles.termItem}>• Penalización: {oc.clausula_penalizacion}</Text>
              )}
              <Text style={styles.termItem}>• Es obligatorio indicar el N° de esta orden de compra en la factura correspondiente.</Text>
            </View>
            <View style={{ flex: 0.8 }}>
              <PdfTotalsIva montoConIva={oc.monto_total} brandColor={brandColor} labelFinal="Total compra" />
            </View>
          </View>

          <PdfFooter texto="Documento generado automáticamente por el sistema." />
        </View>
      </Page>
    </Document>
  );
}
