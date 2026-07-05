import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import type { Cotizacion } from "@/types";
import PdfHeaderEmpresa from "./PdfHeaderEmpresa";
import type { DatosEmpresa } from "@/lib/config-sitio";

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

export default function CotizacionPDF({ cotizacion: c, empresa }: { cotizacion: Cotizacion; empresa?: DatosEmpresa }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <PdfHeaderEmpresa empresa={empresa} numeroDocumento={`Solicitud ${c.id.slice(0, 8).toUpperCase()}`} />

        <Text style={styles.title}>Presupuesto de Evento</Text>

        {/* Cliente */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Datos del Cliente</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre</Text>
            <Text style={styles.value}>
              {c.nombre_cliente}
              {c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{c.email}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Teléfono</Text>
            <Text style={styles.value}>{c.telefono}</Text>
          </View>
        </View>

        {/* Evento */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Detalles del Evento</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Tipo de evento</Text>
            <Text style={styles.value}>{c.tipo_evento}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Fecha</Text>
            <Text style={styles.value}>{c.fecha_evento}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Lugar</Text>
            <Text style={styles.value}>{c.lugar_evento}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Región</Text>
            <Text style={styles.value}>{c.region}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Invitados</Text>
            <Text style={styles.value}>{c.num_invitados}</Text>
          </View>
        </View>

        {/* Servicios */}
        {c.servicios?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Servicios</Text>
            {c.servicios.map((s: string) => (
              <Text key={s} style={{ fontSize: 10, marginBottom: 3 }}>
                • {s}
              </Text>
            ))}
          </View>
        )}

        {/* Monto */}
        {c.monto_cotizado && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Inversión</Text>
            <Text style={{ fontSize: 20, color: "#DB2777", fontFamily: "Helvetica-Bold" }}>
              {new Intl.NumberFormat("es-CL", {
                style: "currency",
                currency: "CLP",
                minimumFractionDigits: 0,
              }).format(c.monto_cotizado)}
            </Text>
          </View>
        )}

        {/* Notas */}
        {c.notas_internas && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notas</Text>
            <Text style={{ fontSize: 10, lineHeight: 1.5 }}>{c.notas_internas}</Text>
          </View>
        )}

        <Text style={styles.footer}>
          Moiras Producciones • ventas@moirasproducciones.cl • Este documento es
          una propuesta sujeta a confirmación.
        </Text>
      </Page>
    </Document>
  );
}
