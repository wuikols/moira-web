import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCLP } from "@/lib/utils";
import type { Propuesta, PropuestaItem } from "@/types";
import PdfHeaderEmpresa from "./PdfHeaderEmpresa";
import type { DatosEmpresa } from "@/lib/config-sitio";

const VIGENCIA_DIAS = 15;

const styles = StyleSheet.create({
  page: {
    padding: 48,
    fontSize: 11,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  header: {
    marginBottom: 32,
    borderBottomWidth: 2,
    borderBottomColor: "#DB2777",
    paddingBottom: 16,
  },
  brand: {
    fontSize: 28,
    color: "#DB2777",
    marginBottom: 2,
  },
  brandSub: {
    fontSize: 9,
    color: "#A16207",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  title: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    marginBottom: 8,
    marginTop: 24,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#9D6A7A",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#FBCFE8",
    paddingBottom: 4,
  },
  row: {
    flexDirection: "row",
    marginBottom: 4,
  },
  label: {
    width: 140,
    color: "#9D6A7A",
    fontSize: 10,
  },
  value: {
    flex: 1,
    fontSize: 10,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#DB2777",
    paddingBottom: 6,
    marginBottom: 6,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#FBCFE8",
  },
  colDescripcion: { flex: 3, fontSize: 10 },
  colCantidad: { flex: 1, fontSize: 10, textAlign: "center" },
  colPrecio: { flex: 1.4, fontSize: 10, textAlign: "right" },
  colSubtotal: { flex: 1.4, fontSize: 10, textAlign: "right" },
  colHeaderText: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#9D6A7A",
    textTransform: "uppercase",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#DB2777",
  },
  disclaimer: {
    marginTop: 28,
    fontSize: 9,
    color: "#9D6A7A",
    lineHeight: 1.5,
  },
  footer: {
    marginTop: "auto",
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#FBCFE8",
    fontSize: 9,
    color: "#9D6A7A",
    textAlign: "center",
  },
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
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeaderEmpresa empresa={empresa} numeroDocumento={`Propuesta v${propuesta.numero_version}`} />

        <Text style={styles.title}>
          Propuesta comercial — Versión {propuesta.numero_version}
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Datos del cliente</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre</Text>
            <Text style={styles.value}>
              {c.nombre_cliente}
              {c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Evento</Text>
            <Text style={styles.value}>
              {c.tipo_evento} — {c.fecha_evento}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalle</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.colDescripcion, styles.colHeaderText]}>Descripción</Text>
            <Text style={[styles.colCantidad, styles.colHeaderText]}>Cant.</Text>
            <Text style={[styles.colPrecio, styles.colHeaderText]}>Precio unit.</Text>
            <Text style={[styles.colSubtotal, styles.colHeaderText]}>Subtotal</Text>
          </View>
          {items.map((it) => (
            <View key={it.id} style={styles.tableRow}>
              <Text style={styles.colDescripcion}>{it.descripcion}</Text>
              <Text style={styles.colCantidad}>{it.cantidad}</Text>
              <Text style={styles.colPrecio}>{formatCLP(it.precio_unitario)}</Text>
              <Text style={styles.colSubtotal}>
                {formatCLP(it.cantidad * it.precio_unitario)}
              </Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={{ fontSize: 14, fontFamily: "Helvetica-Bold", color: "#DB2777" }}>
              Total: {formatCLP(propuesta.monto_total)}
            </Text>
          </View>
        </View>

        {propuesta.mensaje_cliente && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mensaje</Text>
            <Text style={{ fontSize: 10, lineHeight: 1.5 }}>{propuesta.mensaje_cliente}</Text>
          </View>
        )}

        <Text style={styles.disclaimer}>
          Esta propuesta tiene una vigencia de {VIGENCIA_DIAS} días a partir de su fecha de
          envío; pasado ese plazo, los precios y condiciones descritos pueden ajustarse según
          disponibilidad. Los valores indicados no incluyen gastos de traslado fuera de la
          Región Metropolitana ni imprevistos no contemplados en este detalle. Al aprobar esta
          propuesta, usted acepta los términos y montos aquí descritos como base de la
          contratación del servicio.
        </Text>

        <Text style={styles.footer}>
          Moiras Producciones • ventas@moirasproducciones.cl
        </Text>
      </Page>
    </Document>
  );
}
