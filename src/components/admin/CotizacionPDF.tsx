import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { Cotizacion } from "@/types";
import type { DatosEmpresa } from "@/lib/config-sitio";
import { PdfDocHeader, PdfSignatureFooter, PdfTotalsIva, pdfSharedStyles, PDF_COLORS } from "./pdf/PdfBrand";
import { getServicio } from "@/config/servicios";

const styles = StyleSheet.create({
  thDesc: { flex: 2, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase" },
  thValue: { flex: 1, fontSize: 8, fontWeight: 700, color: PDF_COLORS.mutedLight, textTransform: "uppercase", textAlign: "right" },
  tdDesc: { flex: 2, fontSize: 9.5, fontWeight: 700, color: PDF_COLORS.ink },
  tdValue: { flex: 1, fontSize: 9, color: PDF_COLORS.muted, textAlign: "right" },
  bottomSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  termsBlock: {
    flex: 1.2,
    paddingRight: 20,
  },
  termsHeading: {
    fontSize: 9,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 5,
  },
  termItem: {
    fontSize: 8,
    color: PDF_COLORS.mutedLight,
    marginBottom: 2.5,
    lineHeight: 1.4,
  },
  pageBody: {
    flex: 1,
    flexDirection: "column",
    padding: 32,
  },
});

/**
 * Cuántos servicios entran cómodamente en la página 1 junto con la cabecera
 * completa. Estimado conservador (el catálogo real tiene 11 servicios como
 * máximo — src/config/servicios.ts —, así que en la práctica casi ninguna
 * cotización activa esta paginación).
 */
const MAX_ITEMS_PAGINA_1 = 9;

function formatFechaCorta(iso?: string): string {
  if (!iso) return "A confirmar";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
}

function calcularVencimiento(creadaEn?: string): string {
  if (!creadaEn) return "15 días desde emisión";
  const d = new Date(creadaEn);
  if (isNaN(d.getTime())) return "15 días desde emisión";
  d.setDate(d.getDate() + 15);
  return formatFechaCorta(d.toISOString());
}

interface EjecutivoInfo {
  nombre_completo: string;
  email: string;
  celular?: string;
  telefono_whatsapp?: string;
  cargo?: string;
}

function TablaServicios({ items }: { items: string[] }) {
  return (
    <>
      <Text style={pdfSharedStyles.tableBoxLabel}>Detalle de servicios cotizados</Text>
      <View style={pdfSharedStyles.tableBox}>
        <View style={pdfSharedStyles.tableHeader}>
          <Text style={styles.thDesc}>Servicio incluido</Text>
          <Text style={styles.thValue}>Detalle</Text>
        </View>
        {items.map((s, idx) => (
          <View
            key={idx}
            style={idx === items.length - 1 ? { flexDirection: "row", paddingVertical: 6, alignItems: "center" } : pdfSharedStyles.tableRow}
          >
            <Text style={styles.tdDesc}>{getServicio(s)?.titulo ?? s}</Text>
            <Text style={styles.tdValue}>Incluido</Text>
          </View>
        ))}
      </View>
    </>
  );
}

export default function CotizacionPDF({
  cotizacion: c,
  empresa,
  ejecutivo,
  folio,
}: {
  cotizacion: Cotizacion;
  empresa?: DatosEmpresa;
  ejecutivo?: EjecutivoInfo;
  folio: string;
}) {
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;

  const servicios = c.servicios ?? [];
  const serviciosPagina1 = servicios.slice(0, MAX_ITEMS_PAGINA_1);
  const serviciosPagina2 = servicios.slice(MAX_ITEMS_PAGINA_1);
  const hayPagina2 = serviciosPagina2.length > 0;

  const totalFormatted = c.monto_cotizado ? (
    <PdfTotalsIva
      montoConIva={c.monto_cotizado}
      brandColor={brandColor}
      labelFinal="Inversión total"
      nota="*Valores sujetos a disponibilidad al momento de reservar."
    />
  ) : (
    <View style={pdfSharedStyles.totalsBlock}>
      <View style={pdfSharedStyles.totalsDivider}>
        <Text style={pdfSharedStyles.totalsFinalLabel}>Inversión total</Text>
        <Text style={[pdfSharedStyles.totalsFinalValue, { color: brandColor }]}>A confirmar</Text>
      </View>
    </View>
  );

  const bloqueFinal = (
    <>
      <View style={styles.bottomSection}>
        <View style={styles.termsBlock}>
          <Text style={styles.termsHeading}>Términos y condiciones</Text>
          <Text style={styles.termItem}>• Los valores expresados están en pesos chilenos (CLP), IVA incluido.</Text>
          <Text style={styles.termItem}>• Esta cotización es confidencial y válida por 15 días.</Text>
          <Text style={styles.termItem}>• Referencial y sujeta a confirmación de disponibilidad.</Text>
        </View>
        <View style={{ flex: 0.8 }}>{totalFormatted}</View>
      </View>

      <PdfSignatureFooter
        emisorNombre={ejecutivo?.nombre_completo ?? "Equipo Moiras Producciones"}
        emisorCargo={ejecutivo?.cargo}
        emisorEmpresa={empresa?.razonSocial ?? "Moiras Producciones"}
        receptorNombre={`${c.nombre_cliente}${c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}`}
        parrafo={`Este documento constituye una cotización comercial emitida por ${
          empresa?.razonSocial ?? "Moiras Producciones"
        }. Para confirmar tu reserva, por favor confírmanos por escrito o mediante la aceptación formal de la cotización correspondiente.`}
      />
    </>
  );

  return (
    <Document>
      <Page size="A4" style={pdfSharedStyles.page}>
        <View style={[pdfSharedStyles.topBar, { backgroundColor: brandColor }]} />

        <View style={styles.pageBody}>
          <View>
            <PdfDocHeader
              empresa={empresa}
              tipoDocumento="Solicitud"
              folio={folio}
              accentColor={PDF_COLORS.danger}
              metaRows={[
                { label: "Emisión", value: formatFechaCorta(c.created_at) },
                { label: "Vencimiento", value: calcularVencimiento(c.created_at) },
              ]}
            />

            <View style={pdfSharedStyles.infoGrid3}>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Cliente</Text>
                <Text style={pdfSharedStyles.infoTextBold}>
                  {c.nombre_cliente} {c.nombre_pareja ? `& ${c.nombre_pareja}` : ""}
                </Text>
                <Text style={pdfSharedStyles.infoText}>{c.email}</Text>
                <Text style={pdfSharedStyles.infoText}>{c.telefono}</Text>
              </View>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Evento</Text>
                <Text style={pdfSharedStyles.infoTextBold}>{c.tipo_evento}</Text>
                <Text style={pdfSharedStyles.infoText}>{c.lugar_evento}</Text>
                <Text style={pdfSharedStyles.infoText}>Región: {c.region}</Text>
                <Text style={pdfSharedStyles.infoText}>Invitados: {c.num_invitados}</Text>
              </View>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Contacto comercial</Text>
                {ejecutivo ? (
                  <>
                    <Text style={pdfSharedStyles.infoTextBold}>{ejecutivo.nombre_completo}</Text>
                    <Text style={pdfSharedStyles.infoText}>{ejecutivo.email}</Text>
                    <Text style={pdfSharedStyles.infoText}>
                      {ejecutivo.celular || ejecutivo.telefono_whatsapp || ""}
                    </Text>
                  </>
                ) : (
                  <Text style={pdfSharedStyles.infoText}>Sin ejecutivo asignado aún</Text>
                )}
              </View>
            </View>

            <TablaServicios items={serviciosPagina1} />
          </View>

          {!hayPagina2 && <View style={{ marginTop: "auto" }}>{bloqueFinal}</View>}
        </View>
      </Page>

      {hayPagina2 && (
        <Page size="A4" style={pdfSharedStyles.page}>
          <View style={[pdfSharedStyles.topBar, { backgroundColor: brandColor }]} />

          <View style={styles.pageBody}>
            <View>
              <TablaServicios items={serviciosPagina2} />
            </View>
            <View style={{ marginTop: "auto" }}>{bloqueFinal}</View>
          </View>
        </Page>
      )}
    </Document>
  );
}
