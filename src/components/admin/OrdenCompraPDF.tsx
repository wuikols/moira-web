import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import PdfHeaderEmpresa from "./PdfHeaderEmpresa";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { OrdenCompra, OcItem } from "@/types";

const styles = StyleSheet.create({
  page: {
    padding: 48,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  header: {
    marginBottom: 24,
    borderBottomWidth: 2,
    borderBottomColor: "#DB2777",
    paddingBottom: 16,
  },
  brand: { fontSize: 28, color: "#DB2777", marginBottom: 2 },
  brandSub: {
    fontSize: 9,
    color: "#A16207",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    marginBottom: 16,
    marginTop: 16,
  },
  h2: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#9D6A7A",
    marginTop: 14,
    marginBottom: 6,
  },
  p: { fontSize: 10, lineHeight: 1.5, marginBottom: 6 },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#DB2777",
    paddingBottom: 4,
    marginTop: 6,
    marginBottom: 4,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#FBCFE8",
  },
  colDescripcion: { flex: 2, fontSize: 9 },
  colCantidad: { flex: 0.6, fontSize: 9, textAlign: "right" },
  colPrecio: { flex: 1, fontSize: 9, textAlign: "right" },
  colHeaderText: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#9D6A7A",
    textTransform: "uppercase",
  },
  footer: {
    marginTop: "auto",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#FBCFE8",
    fontSize: 8,
    color: "#9D6A7A",
    textAlign: "center",
  },
});

interface Props {
  oc: OrdenCompra;
  items: OcItem[];
  proveedorNombre: string;
  empresa?: DatosEmpresa;
}

export default function OrdenCompraPDF({ oc, items, proveedorNombre, empresa }: Props) {
  const razonSocialProductora =
    empresa?.razonSocial ?? process.env.PRODUCTORA_RAZON_SOCIAL ?? "(pendiente)";
  const rutProductora = empresa?.rut ?? process.env.PRODUCTORA_RUT ?? "(pendiente)";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeaderEmpresa empresa={empresa} numeroDocumento={`OC-${oc.id.slice(0, 8).toUpperCase()}`} />

        <Text style={styles.title}>Orden de Compra</Text>

        <Text style={styles.p}>
          <Text style={{ fontFamily: "Helvetica-Bold" }}>{razonSocialProductora}</Text>, RUT{" "}
          {rutProductora}, encarga a <Text style={{ fontFamily: "Helvetica-Bold" }}>{proveedorNombre}</Text> los
          servicios detallados a continuación, conforme a los términos de esta orden de compra.
        </Text>

        <Text style={styles.h2}>Detalle</Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.colDescripcion, styles.colHeaderText]}>Descripción</Text>
          <Text style={[styles.colCantidad, styles.colHeaderText]}>Cant.</Text>
          <Text style={[styles.colPrecio, styles.colHeaderText]}>Precio unit.</Text>
          <Text style={[styles.colPrecio, styles.colHeaderText]}>Subtotal</Text>
        </View>
        {items.map((it) => (
          <View key={it.id} style={styles.tableRow}>
            <Text style={styles.colDescripcion}>{it.descripcion}</Text>
            <Text style={styles.colCantidad}>{it.cantidad}</Text>
            <Text style={styles.colPrecio}>{formatCLP(it.precio_unitario)}</Text>
            <Text style={styles.colPrecio}>{formatCLP(it.cantidad * it.precio_unitario)}</Text>
          </View>
        ))}

        <View style={{ marginTop: 10, alignItems: "flex-end" }}>
          <Text style={{ fontSize: 12, fontFamily: "Helvetica-Bold", color: "#DB2777" }}>
            Total: {formatCLP(oc.monto_total)}
          </Text>
        </View>

        {oc.cronograma_acceso && (
          <>
            <Text style={styles.h2}>Cronograma de acceso</Text>
            <Text style={styles.p}>{oc.cronograma_acceso}</Text>
          </>
        )}

        {oc.clausula_penalizacion && (
          <>
            <Text style={styles.h2}>Cláusula de penalización por retraso</Text>
            <Text style={styles.p}>{oc.clausula_penalizacion}</Text>
          </>
        )}

        <Text style={styles.footer}>
          Moiras Producciones • ventas@moirasproducciones.cl
          {oc.enviada_en ? ` • Emitida el ${formatDate(oc.enviada_en)}` : ""}
        </Text>
      </Page>
    </Document>
  );
}
