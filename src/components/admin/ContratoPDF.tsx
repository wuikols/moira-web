import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCLP, formatDate } from "@/lib/utils";
import PdfHeaderEmpresa from "./PdfHeaderEmpresa";
import type { DatosEmpresa } from "@/lib/config-sitio";
import type { Contrato, ContratoHito } from "@/types";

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
  colMonto: { flex: 1, fontSize: 9, textAlign: "right" },
  colFecha: { flex: 1.2, fontSize: 9, textAlign: "right" },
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
  contrato: Contrato;
  hitos: ContratoHito[];
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
    lugar_evento: string;
  };
  rutCliente?: string;
  empresa?: DatosEmpresa;
}

export default function ContratoPDF({ contrato, hitos, cotizacion: c, rutCliente, empresa }: Props) {
  const razonSocialProductora =
    empresa?.razonSocial ?? process.env.PRODUCTORA_RAZON_SOCIAL ?? "(pendiente)";
  const rutProductora = empresa?.rut ?? process.env.PRODUCTORA_RUT ?? "(pendiente)";

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeaderEmpresa empresa={empresa} numeroDocumento={`Contrato v${contrato.numero_version}`} />

        <Text style={styles.title}>Contrato de Prestación de Servicios de Producción de Eventos</Text>

        <Text style={styles.p}>
          En Santiago de Chile, entre <Text style={{ fontFamily: "Helvetica-Bold" }}>{razonSocialProductora}</Text>,
          RUT {rutProductora}, que opera bajo el nombre comercial Moiras Producciones, en adelante
          &quot;la Productora&quot;; y{" "}
          <Text style={{ fontFamily: "Helvetica-Bold" }}>
            {c.nombre_cliente}
            {c.nombre_pareja ? ` y ${c.nombre_pareja}` : ""}
          </Text>
          , RUT {rutCliente ?? "(pendiente de confirmar por el cliente)"}, en adelante &quot;el
          Cliente&quot;; se acuerda el siguiente contrato de prestación de servicios.
        </Text>

        <Text style={styles.h2}>1. Objeto del contrato</Text>
        <Text style={styles.p}>
          La Productora se obliga a prestar al Cliente los servicios detallados en la propuesta
          comercial aprobada, para el evento {c.tipo_evento} a realizarse el día {c.fecha_evento} en{" "}
          {c.lugar_evento}.
        </Text>

        <Text style={styles.h2}>2. Precio y forma de pago</Text>
        <Text style={styles.p}>
          El precio total es de {formatCLP(contrato.monto_total)} (IVA incluido), pagadero según:
        </Text>
        <View style={styles.tableHeader}>
          <Text style={[styles.colDescripcion, styles.colHeaderText]}>Hito</Text>
          <Text style={[styles.colMonto, styles.colHeaderText]}>Monto</Text>
          <Text style={[styles.colFecha, styles.colHeaderText]}>Vencimiento</Text>
        </View>
        {hitos.map((h) => (
          <View key={h.id} style={styles.tableRow}>
            <Text style={styles.colDescripcion}>{h.descripcion}</Text>
            <Text style={styles.colMonto}>{formatCLP(h.monto)}</Text>
            <Text style={styles.colFecha}>
              {h.fecha_vencimiento ? formatDate(h.fecha_vencimiento) : "Al firmar"}
            </Text>
          </View>
        ))}

        <Text style={styles.h2}>3. Alcance de los servicios</Text>
        <Text style={styles.p}>
          Los servicios contratados, su descripción y condiciones técnicas se especifican en la
          propuesta comercial aprobada por el Cliente, que forma parte integrante de este contrato.
        </Text>

        <Text style={styles.h2}>4. Obligaciones del Cliente</Text>
        <Text style={styles.p}>
          El Cliente se obliga a entregar oportunamente la información necesaria para la ejecución
          del evento, permitir el acceso al lugar en los horarios acordados, y cumplir el calendario
          de pagos indicado en la cláusula 2.
        </Text>

        <Text style={styles.h2}>5. Política de cancelación y fuerza mayor</Text>
        <Text style={styles.p}>{contrato.politica_cancelacion_cliente}</Text>
        <Text style={styles.p}>
          Ninguna de las partes será responsable por incumplimientos debidos a caso fortuito o fuerza
          mayor, debiendo notificar a la otra parte tan pronto sea posible.
        </Text>

        <Text style={styles.h2}>6. Protección de datos personales</Text>
        <Text style={styles.p}>
          La Productora tratará los datos personales conforme a su Política de Privacidad y a la Ley
          N° 21.719.
        </Text>

        <Text style={styles.h2}>7. Firma electrónica</Text>
        <Text style={styles.p}>
          Este contrato se suscribe mediante firma electrónica simple, conforme a la Ley N° 19.799,
          verificando la identidad del firmante por correo electrónico y código de un solo uso, con
          registro de fecha, hora, IP y navegador como respaldo de la transacción.
        </Text>

        <Text style={styles.h2}>8. Ley aplicable</Text>
        <Text style={styles.p}>
          Este contrato se rige por las leyes de Chile. Cualquier controversia se somete a los
          tribunales de Santiago.
        </Text>

        <Text style={styles.footer}>
          Moiras Producciones • ventas@moirasproducciones.cl
          {contrato.hash_documento ? ` • Hash: ${contrato.hash_documento.slice(0, 16)}…` : ""}
        </Text>
      </Page>
    </Document>
  );
}
