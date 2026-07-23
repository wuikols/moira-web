import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { formatCLP } from "@/lib/utils";
import type { FichaTecnicaEventoItem } from "@/types";
import type { DatosEmpresa } from "@/lib/config-sitio";
import {
  PdfDocHeader,
  PdfFooter,
  PdfTotalsIva,
  pdfSharedStyles,
  PDF_COLORS,
  formatFechaEventoCorta,
  formatHorarioEvento,
} from "./PdfBrand";

const styles = StyleSheet.create({
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase" },
  thCant: { flex: 0.5, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "center" },
  thPrecio: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  thTotal: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  tdDescTitle: { fontSize: 9.5, fontWeight: 700, color: PDF_COLORS.ink },
  tdPrecio: { flex: 1, fontSize: 9, color: PDF_COLORS.muted, textAlign: "right" },
  tdTotal: { flex: 1, fontSize: 9, fontWeight: 700, color: PDF_COLORS.ink, textAlign: "right" },
  pageBody: {
    flex: 1,
    flexDirection: "column",
    padding: 32,
  },
  notasBlock: {
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    borderRadius: 10,
    padding: 12,
    marginTop: 14,
    marginBottom: 14,
  },
  notasHeading: {
    fontSize: 9,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 6,
  },
  notasTexto: {
    fontSize: 9,
    color: PDF_COLORS.muted,
    lineHeight: 1.5,
  },
  seccionHeading: {
    fontSize: 11,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginTop: 18,
    marginBottom: 8,
  },
  planoImagen: {
    width: "100%",
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    borderRadius: 6,
  },
  fotosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  fotoBox: {
    width: "48%",
  },
  fotoImagen: {
    width: "100%",
    height: 140,
    objectFit: "cover",
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    borderRadius: 6,
  },
  fotoDescripcion: {
    fontSize: 8,
    color: PDF_COLORS.muted,
    marginTop: 3,
  },
});

function TablaItems({ items }: { items: FichaTecnicaEventoItem[] }) {
  return (
    <View style={pdfSharedStyles.table}>
      <View style={pdfSharedStyles.tableHeader}>
        <Text style={styles.thDesc}>Descripción</Text>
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
  );
}

interface Props {
  items: FichaTecnicaEventoItem[];
  notasTecnicas?: string;
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
    hora_inicio?: string;
    hora_termino?: string;
    lugar_evento?: string;
  };
  empresa?: DatosEmpresa;
  folio: string;
  planoImagenUrl?: string;
  fotos?: { url?: string; descripcion?: string }[];
}

export default function FichaTecnicaPDF({
  items,
  notasTecnicas,
  cotizacion: c,
  empresa,
  folio,
  planoImagenUrl,
  fotos,
}: Props) {
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;
  const nombreCliente = `${c.nombre_cliente}${c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}`;
  const total = items.reduce((acc, it) => acc + it.cantidad * it.precio_unitario, 0);

  return (
    <Document>
      <Page size="A4" style={pdfSharedStyles.page}>
        <View style={[pdfSharedStyles.topBar, { backgroundColor: brandColor }]} />

        <View style={styles.pageBody}>
          <View>
            <PdfDocHeader
              empresa={empresa}
              tipoDocumento="Ficha Técnica del Evento"
              folio={folio}
              accentColor={brandColor}
              metaRows={[
                { label: "Cliente", value: nombreCliente },
                { label: "Fecha evento", value: formatFechaEventoCorta(c.fecha_evento) },
              ]}
            />

            <View style={pdfSharedStyles.infoGrid3}>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Evento</Text>
                <Text style={pdfSharedStyles.infoTextBold}>{c.tipo_evento}</Text>
                <Text style={pdfSharedStyles.infoText}>Horario: {formatHorarioEvento(c.hora_inicio, c.hora_termino)}</Text>
              </View>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Lugar</Text>
                <Text style={pdfSharedStyles.infoText}>{c.lugar_evento || "A confirmar"}</Text>
              </View>
            </View>

            <TablaItems items={items} />

            {notasTecnicas && (
              <View style={styles.notasBlock}>
                <Text style={styles.notasHeading}>Notas técnicas</Text>
                <Text style={styles.notasTexto}>{notasTecnicas}</Text>
              </View>
            )}

            <View style={{ alignItems: "flex-end", marginTop: 8 }}>
              <View style={{ width: "45%" }}>
                <PdfTotalsIva montoConIva={total} brandColor={brandColor} />
              </View>
            </View>

            {planoImagenUrl && (
              <View break>
                <Text style={styles.seccionHeading}>Plano del salón</Text>
                {/* Image aquí es de @react-pdf/renderer (documento PDF, no DOM) — no soporta alt */}
                {/* eslint-disable-next-line jsx-a11y/alt-text */}
                <Image src={planoImagenUrl} style={styles.planoImagen} />
              </View>
            )}

            {fotos && fotos.length > 0 && (
              <View break={!planoImagenUrl}>
                <Text style={styles.seccionHeading}>Fotos del lugar</Text>
                <View style={styles.fotosGrid}>
                  {fotos.map((foto, i) => (
                    <View key={i} style={styles.fotoBox} wrap={false}>
                      {/* eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf/renderer, no DOM */}
                      <Image src={foto.url} style={styles.fotoImagen} />
                      {foto.descripcion && <Text style={styles.fotoDescripcion}>{foto.descripcion}</Text>}
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          <View style={{ marginTop: "auto" }}>
            <PdfFooter texto="Anexo A del Contrato de Prestación de Servicios — Moiras Producciones" />
          </View>
        </View>
      </Page>
    </Document>
  );
}
