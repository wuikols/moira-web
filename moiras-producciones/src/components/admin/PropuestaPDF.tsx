import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatCLP } from "@/lib/utils";
import type { Propuesta, PropuestaItem } from "@/types";
import type { DatosEmpresa } from "@/lib/config-sitio";
import {
  PdfDocHeader,
  PdfFooter,
  PdfSignatureFooter,
  PdfTotalsIva,
  pdfSharedStyles,
  PDF_COLORS,
  formatFechaEventoCorta,
  formatHorarioEvento,
  formatFechaHora,
} from "./pdf/PdfBrand";

/** Misma ventana de vigencia usada en la página pública /propuesta/[token]. */
const VIGENCIA_DIAS = 15;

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
  termsBlock: {
    flex: 1.2,
    paddingRight: 28,
  },
  termsHeading: {
    fontSize: 9,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 8,
  },
  termItem: {
    fontSize: 8.5,
    color: PDF_COLORS.mutedLight,
    marginBottom: 4,
    lineHeight: 1.5,
  },
  pageBody: {
    flex: 1,
    flexDirection: "column",
    padding: 32,
  },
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

/**
 * Cuántos ítems entran cómodamente en la página 1 junto con la cabecera
 * completa, antes de pasar a una segunda página (mismo criterio que
 * CotizacionPDF.tsx para mantener el bloque final anclado al pie).
 */
const MAX_ITEMS_PAGINA_1 = 8;

function TablaItems({ items }: { items: PropuestaItem[] }) {
  return (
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
  );
}

interface Props {
  propuesta: Propuesta;
  items: PropuestaItem[];
  cotizacion: {
    nombre_cliente: string;
    nombre_pareja?: string;
    tipo_evento: string;
    fecha_evento: string;
    hora_inicio?: string;
    hora_termino?: string;
    lugar_evento?: string;
    email?: string;
    telefono?: string;
    clientes?: { nombre?: string; razon_social?: string; rut?: string; direccion?: string } | null;
  };
  empresa?: DatosEmpresa;
  ejecutivo?: { nombre_completo: string; cargo?: string; email?: string; celular?: string; telefono_whatsapp?: string };
  folio: string;
}

export default function PropuestaPDF({ propuesta, items, cotizacion: c, empresa, ejecutivo, folio }: Props) {
  const cliente = c.clientes;
  const nombreCliente = cliente?.razon_social || cliente?.nombre || `${c.nombre_cliente}${c.nombre_pareja ? ` & ${c.nombre_pareja}` : ""}`;
  const brandColor = empresa?.colores?.primary || PDF_COLORS.brand;
  const timbreUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/images/Timbre.png`;
  const aceptacion =
    propuesta.estado === "aprobada" && propuesta.decidida_en
      ? { email: c.email || "(no registrado)", fecha: formatFechaHora(propuesta.decidida_en) }
      : undefined;

  let vencida = false;
  if (propuesta.enviada_en && propuesta.estado !== "aprobada") {
    const vencimiento = new Date(propuesta.enviada_en);
    vencimiento.setDate(vencimiento.getDate() + VIGENCIA_DIAS);
    vencida = vencimiento < new Date();
  }

  const estadoBanner =
    propuesta.estado === "rechazada"
      ? {
          texto: propuesta.motivo_rechazo
            ? `Cotización rechazada por el cliente — Motivo: ${propuesta.motivo_rechazo}`
            : "Cotización rechazada por el cliente",
        }
      : vencida
        ? { texto: "Cotización vencida — contacta al cliente para una versión actualizada" }
        : null;

  const vigenciaTexto =
    propuesta.estado === "rechazada"
      ? "• Esta cotización fue rechazada por el cliente."
      : vencida
        ? "• Esta cotización ya venció."
        : "• Esta cotización tiene una vigencia de 15 días.";

  const parrafoFirma =
    propuesta.estado === "rechazada" || vencida
      ? `Este documento constituye una cotización comercial emitida por ${
          empresa?.razonSocial ?? "Moiras Producciones"
        }. ${propuesta.estado === "rechazada" ? "Fue rechazada por el cliente." : "Ya no se encuentra vigente."}`
      : `Este documento constituye una cotización comercial emitida por ${
          empresa?.razonSocial ?? "Moiras Producciones"
        }. Válida por 15 días desde su envío.`;

  const itemsPagina1 = items.slice(0, MAX_ITEMS_PAGINA_1);
  const itemsPagina2 = items.slice(MAX_ITEMS_PAGINA_1);
  const hayPagina2 = itemsPagina2.length > 0;

  const bloqueFinal = (
    <>
      <View style={styles.bottomSection}>
        <View style={styles.termsBlock}>
          <Text style={styles.termsHeading}>Términos y condiciones</Text>
          <Text style={styles.termItem}>{vigenciaTexto}</Text>
          <Text style={styles.termItem}>• Los valores expresados están en pesos chilenos (CLP).</Text>
          {propuesta.mensaje_cliente && (
            <Text style={[styles.termItem, { marginTop: 8, fontStyle: "italic" }]}>
              {propuesta.mensaje_cliente}
            </Text>
          )}
        </View>
        <View style={{ flex: 0.8 }}>
          <PdfTotalsIva montoConIva={propuesta.monto_total} brandColor={brandColor} labelFinal="Total a pagar" />
        </View>
      </View>

      <PdfSignatureFooter
        emisorNombre={ejecutivo?.nombre_completo ?? "Equipo Moiras Producciones"}
        emisorCargo={ejecutivo?.cargo}
        emisorEmpresa={empresa?.razonSocial ?? "Moiras Producciones"}
        receptorNombre={nombreCliente}
        parrafo={parrafoFirma}
        timbreUrl={estadoBanner ? undefined : timbreUrl}
        brandColor={brandColor}
        aceptacion={aceptacion}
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
              tipoDocumento="Cotización"
              folio={folio}
              accentColor={PDF_COLORS.danger}
              metaRows={[
                { label: "Versión", value: `v${propuesta.numero_version}` },
                { label: "Fecha evento", value: formatFechaEventoCorta(c.fecha_evento) },
              ]}
            />

            {estadoBanner && (
              <View style={[styles.estadoBanner, { borderColor: PDF_COLORS.danger, backgroundColor: "#FEF2F2" }]}>
                <Text style={[styles.estadoBannerTexto, { color: PDF_COLORS.danger }]}>{estadoBanner.texto}</Text>
              </View>
            )}

            <View style={pdfSharedStyles.infoGrid3}>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Cliente</Text>
                <Text style={pdfSharedStyles.infoTextBold}>{nombreCliente}</Text>
                {cliente?.rut && <Text style={pdfSharedStyles.infoText}>RUT: {cliente.rut}</Text>}
                {cliente?.direccion && <Text style={pdfSharedStyles.infoText}>{cliente.direccion}</Text>}
                {c.email && <Text style={pdfSharedStyles.infoText}>{c.email}</Text>}
                {c.telefono && <Text style={pdfSharedStyles.infoText}>{c.telefono}</Text>}
              </View>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Evento</Text>
                <Text style={pdfSharedStyles.infoTextBold}>{c.tipo_evento}</Text>
                <Text style={pdfSharedStyles.infoText}>Horario: {formatHorarioEvento(c.hora_inicio, c.hora_termino)}</Text>
                {c.lugar_evento && <Text style={pdfSharedStyles.infoText}>{c.lugar_evento}</Text>}
              </View>
              <View style={pdfSharedStyles.infoCol3}>
                <Text style={pdfSharedStyles.infoHeading}>Contacto comercial</Text>
                {ejecutivo ? (
                  <>
                    <Text style={pdfSharedStyles.infoTextBold}>{ejecutivo.nombre_completo}</Text>
                    {ejecutivo.email && <Text style={pdfSharedStyles.infoText}>{ejecutivo.email}</Text>}
                    <Text style={pdfSharedStyles.infoText}>
                      {ejecutivo.celular || ejecutivo.telefono_whatsapp || ""}
                    </Text>
                  </>
                ) : (
                  <Text style={pdfSharedStyles.infoText}>Sin ejecutivo asignado aún</Text>
                )}
              </View>
            </View>

            <TablaItems items={itemsPagina1} />
          </View>

          {!hayPagina2 && <View style={{ marginTop: "auto" }}>{bloqueFinal}</View>}

          <PdfFooter />
        </View>
      </Page>

      {hayPagina2 && (
        <Page size="A4" style={pdfSharedStyles.page}>
          <View style={[pdfSharedStyles.topBar, { backgroundColor: brandColor }]} />

          <View style={styles.pageBody}>
            <View>
              <TablaItems items={itemsPagina2} />
            </View>
            <View style={{ marginTop: "auto" }}>{bloqueFinal}</View>

            <PdfFooter />
          </View>
        </Page>
      )}
    </Document>
  );
}
