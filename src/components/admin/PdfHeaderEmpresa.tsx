import { Text, View, StyleSheet } from "@react-pdf/renderer";
import type { DatosEmpresa } from "@/lib/config-sitio";

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    borderBottomWidth: 2,
    borderBottomColor: "#DB2777",
    paddingBottom: 14,
  },
  brand: { fontSize: 26, color: "#DB2777" },
  brandSub: {
    fontSize: 8,
    color: "#A16207",
    letterSpacing: 2,
    textTransform: "uppercase",
    marginTop: 1,
  },
  empresa: {
    alignItems: "flex-end",
  },
  linea: { fontSize: 8, color: "#6B6B70", lineHeight: 1.5 },
  lineaFuerte: { fontSize: 9, color: "#1a1a1a", fontFamily: "Helvetica-Bold" },
  docInfo: {
    marginTop: 6,
    fontSize: 8,
    color: "#9D6A7A",
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
  },
});

/**
 * Encabezado común de todos los documentos PDF: identidad de la empresa
 * completa (desde Ajustes → Empresa y sitio) + número/fecha del documento.
 */
export default function PdfHeaderEmpresa({
  empresa,
  numeroDocumento,
}: {
  empresa?: DatosEmpresa;
  numeroDocumento?: string;
}) {
  const nombre = empresa?.nombreComercial ?? "Moiras Producciones";
  const [primeraPalabra, ...resto] = nombre.split(" ");

  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.brand}>{primeraPalabra}</Text>
        <Text style={styles.brandSub}>{resto.join(" ") || "Producciones"}</Text>
        {numeroDocumento && <Text style={styles.docInfo}>{numeroDocumento}</Text>}
      </View>

      {empresa && (
        <View style={styles.empresa}>
          <Text style={styles.lineaFuerte}>{empresa.razonSocial}</Text>
          <Text style={styles.linea}>RUT {empresa.rut}</Text>
          {empresa.direccion && <Text style={styles.linea}>{empresa.direccion}</Text>}
          {empresa.telefono && <Text style={styles.linea}>{empresa.telefono}</Text>}
          {empresa.email && <Text style={styles.linea}>{empresa.email}</Text>}
        </View>
      )}
    </View>
  );
}
