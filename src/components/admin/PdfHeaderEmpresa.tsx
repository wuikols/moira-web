import { Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import type { DatosEmpresa } from "@/lib/config-sitio";

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 32,
  },
  leftColumn: {
    flexDirection: "column",
    maxWidth: "55%",
  },
  logo: {
    width: 140,
    height: 45,
    objectFit: "contain",
    marginBottom: 16,
  },
  empresaTextRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  lineaFuerte: { 
    fontSize: 9, 
    color: "#111827", 
    fontFamily: "Open Sans", 
    fontWeight: 700,
  },
  linea: { 
    fontSize: 8, 
    color: "#6B7280", 
    fontFamily: "Open Sans",
  },
  rightColumn: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingTop: 14,
    paddingBottom: 14,
    paddingLeft: 16,
    paddingRight: 16,
    minWidth: 220,
  },
  docLabel: {
    fontSize: 8,
    color: "#9CA3AF",
    fontFamily: "Open Sans",
    textTransform: "uppercase",
    marginBottom: 6,
    letterSpacing: 1,
  },
  docValue: {
    fontSize: 14,
    color: "#111827",
    fontFamily: "Open Sans",
    fontWeight: 700,
    textTransform: "uppercase",
  }
});

export default function PdfHeaderEmpresa({
  empresa,
  numeroDocumento,
}: {
  empresa?: DatosEmpresa;
  numeroDocumento?: string;
}) {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const logoUrl = `${baseUrl}/images/Logo%20PNG.png`;

  // Parsear el documento para que luzca como el de referencia
  // Ej: "Contrato Folio: 12345" -> Label: CONTRATO, Value: FOLIO 12345
  let label = "DOCUMENTO CORPORATIVO";
  let value = numeroDocumento || "";

  if (numeroDocumento) {
    const upper = numeroDocumento.toUpperCase();
    if (upper.includes("CONTRATO")) {
      label = "CONTRATO DE SERVICIOS";
      value = upper.replace("CONTRATO ", "");
    } else if (upper.includes("SOLICITUD")) {
      label = "COTIZACIÓN CORPORATIVA";
      value = upper.replace("SOLICITUD ", "FOLIO: COT");
    } else if (upper.includes("PROPUESTA")) {
      label = "PROPUESTA COMERCIAL";
      value = upper.replace("PROPUESTA ", "FOLIO: ");
    } else if (upper.includes("OC-")) {
      label = "ORDEN DE COMPRA";
      value = upper.replace("OC-", "FOLIO: OC");
    }
  }

  return (
    <View style={styles.headerContainer}>
      <View style={styles.leftColumn}>
        <Image style={styles.logo} src={logoUrl} />
        
        <View style={styles.empresaTextRow}>
          <Text style={styles.lineaFuerte}>{empresa?.razonSocial || "Mayar Solutions Spa"}</Text>
          <Text style={styles.linea}>  ·  RUT: {empresa?.rut || "77.796.206-K"}</Text>
        </View>
        
        {empresa?.direccion && (
          <View style={styles.empresaTextRow}>
            <Text style={styles.linea}>{empresa.direccion}</Text>
          </View>
        )}
        
        <View style={styles.empresaTextRow}>
          <Text style={styles.linea}>{empresa?.telefono || "+56 9 1234 5678"}</Text>
          <Text style={styles.linea}>  ·  {empresa?.email || "ventas@moirasproducciones.cl"}</Text>
        </View>

        <View style={styles.empresaTextRow}>
          <Text style={styles.linea}>www.moirasproducciones.cl</Text>
        </View>
      </View>

      {numeroDocumento && (
        <View style={styles.rightColumn}>
          <Text style={styles.docLabel}>{label}</Text>
          <Text style={styles.docValue}>{value}</Text>
        </View>
      )}
    </View>
  );
}


