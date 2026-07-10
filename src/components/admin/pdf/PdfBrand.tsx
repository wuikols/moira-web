import path from "path";
import { StyleSheet, Text, View, Image, Font } from "@react-pdf/renderer";
import type { DatosEmpresa } from "@/lib/config-sitio";

/**
 * Fuente Inter servida localmente (@fontsource/inter) en vez de la fuente
 * "Open Sans" que se cargaba antes desde un CDN externo (jsdelivr): esa
 * fuente tenía un bug real que rompía la combinación "fi" en el texto
 * ("confidencial" salía "confdencial", perdiendo la i). Registrado una sola
 * vez acá porque todos los PDF importan este archivo.
 */
const FONTS_DIR = path.join(process.cwd(), "node_modules/@fontsource/inter/files");
Font.register({
  family: "Inter",
  fonts: [
    { src: path.join(FONTS_DIR, "inter-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(FONTS_DIR, "inter-latin-400-italic.woff"), fontWeight: 400, fontStyle: "italic" },
    { src: path.join(FONTS_DIR, "inter-latin-600-normal.woff"), fontWeight: 600 },
    { src: path.join(FONTS_DIR, "inter-latin-700-normal.woff"), fontWeight: 700 },
  ],
});

/**
 * Paleta y piezas compartidas entre los 4 PDFs del CRM (Cotización, Propuesta,
 * Orden de Compra, Contrato). El logo real (ancho 3000x1103, ratio ~2.72:1) se
 * escala manteniendo proporción — nunca se estira a un cuadrado.
 */
export const PDF_COLORS = {
  brand: "#FF6A00",
  danger: "#DC2626",
  ink: "#0F172A",
  muted: "#475569",
  mutedLight: "#64748B",
  bgSoft: "#F8FAFC",
  border: "#F1F5F9",
  borderStrong: "#E2E8F0",
};

export const pdfSharedStyles = StyleSheet.create({
  page: {
    backgroundColor: "#FFFFFF",
    fontFamily: "Inter",
    color: PDF_COLORS.ink,
  },
  topBar: {
    height: 6,
    width: "100%",
  },
  container: {
    padding: 32,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  logo: {
    width: 120,
    height: 44,
    objectFit: "contain",
    marginBottom: 8,
  },
  companyName: {
    fontSize: 10.5,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 1,
  },
  companyInfo: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedLight,
    lineHeight: 1.3,
  },
  folioBox: {
    borderWidth: 2,
    borderRadius: 6,
    paddingVertical: 7,
    paddingHorizontal: 16,
    width: 210,
    alignItems: "center",
    marginBottom: 5,
  },
  folioLabel: {
    fontSize: 10.5,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    textAlign: "center",
    lineHeight: 1.3,
    marginBottom: 4,
  },
  folioValue: {
    fontSize: 12,
    fontWeight: 700,
  },
  metaBox: {
    width: 210,
    backgroundColor: PDF_COLORS.bgSoft,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    padding: 7,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2,
  },
  metaRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.borderStrong,
  },
  metaLabel: {
    fontSize: 8,
    fontWeight: 600,
    color: PDF_COLORS.muted,
  },
  metaValue: {
    fontSize: 8,
    color: PDF_COLORS.ink,
    fontWeight: 700,
  },
  infoGrid: {
    flexDirection: "row",
    backgroundColor: PDF_COLORS.bgSoft,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    marginBottom: 14,
  },
  infoCol: {
    flex: 1,
  },
  infoHeading: {
    fontSize: 7.5,
    fontWeight: 700,
    color: "#94A3B8",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  infoTextBold: {
    fontSize: 9.5,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 1.5,
  },
  infoText: {
    fontSize: 8,
    color: PDF_COLORS.muted,
    marginBottom: 1.5,
  },
  infoGrid3: {
    flexDirection: "row",
    backgroundColor: PDF_COLORS.bgSoft,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    marginBottom: 14,
  },
  infoCol3: {
    flex: 1,
    paddingRight: 8,
  },
  table: {
    marginBottom: 14,
  },
  tableBoxLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: PDF_COLORS.mutedLight,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  tableBox: {
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 2,
    borderBottomColor: PDF_COLORS.borderStrong,
    paddingBottom: 5,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.border,
    paddingVertical: 6,
    alignItems: "center",
  },
  qtyBadge: {
    fontSize: 8.5,
    color: PDF_COLORS.muted,
    backgroundColor: PDF_COLORS.bgSoft,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
    alignSelf: "center",
    textAlign: "center",
  },
  totalsBlock: {
    backgroundColor: PDF_COLORS.bgSoft,
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: PDF_COLORS.border,
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  totalsRowLabel: {
    fontSize: 9,
    color: PDF_COLORS.mutedLight,
  },
  totalsRowValue: {
    fontSize: 9,
    fontWeight: 600,
    color: PDF_COLORS.ink,
  },
  totalsDivider: {
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.borderStrong,
    paddingTop: 6,
    marginTop: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalsFinalLabel: {
    fontSize: 10,
    fontWeight: 700,
    color: PDF_COLORS.ink,
  },
  totalsFinalValue: {
    fontSize: 16,
    fontWeight: 700,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 10,
  },
  signatureFooterRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 6,
    marginBottom: 10,
  },
  signatureCol: {
    alignItems: "center",
    width: "45%",
  },
  signatureTopWrap: {
    height: 90,
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 6,
  },
  signatureTimbre: {
    width: 80,
    height: 80,
    objectFit: "contain",
    position: "relative",
    top: 16,
  },
  signatureAceptadaTitulo: {
    fontSize: 8.5,
    fontWeight: 700,
    marginBottom: 3,
    textAlign: "center",
  },
  signatureColLine: {
    width: "70%",
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.borderStrong,
    marginBottom: 6,
  },
  signatureFooterName: {
    fontSize: 9.5,
    fontWeight: 700,
    color: PDF_COLORS.ink,
    marginBottom: 2,
    textAlign: "center",
  },
  signatureFooterMeta: {
    fontSize: 8.5,
    color: PDF_COLORS.mutedLight,
    marginBottom: 1,
    textAlign: "center",
  },
  signatureFooterParrafo: {
    fontSize: 7.5,
    color: PDF_COLORS.mutedLight,
    lineHeight: 1.4,
  },
  footerFixed: {
    position: "absolute",
    bottom: 24,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 10,
  },
  footerText: {
    fontSize: 8,
    color: PDF_COLORS.mutedLight,
  },
});

/**
 * Para fechas sin hora (ej. fecha_evento, "YYYY-MM-DD"): parsear con `new
 * Date(iso)` la interpreta como medianoche UTC, y toLocaleDateString con la
 * zona horaria del servidor puede mostrar el día anterior. Se arman los
 * componentes año/mes/día a mano para que el día mostrado sea siempre el
 * que se guardó, sin importar la zona horaria del servidor. Usado por los 4
 * PDF del CRM al mostrar la fecha del evento.
 */
export function formatFechaEventoCorta(fecha?: string): string {
  if (!fecha) return "A confirmar";
  const [y, m, d] = fecha.split("-").map(Number);
  if (!y || !m || !d) return fecha;
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", { day: "2-digit", month: "short", year: "numeric" });
}

/** Postgres `time` vuelve como "HH:MM:SS" — se recorta a "HH:MM" para mostrar. */
export function formatHoraCorta(hora?: string): string | null {
  if (!hora) return null;
  return hora.slice(0, 5);
}

/** Rango de horario del evento a partir de hora_inicio/hora_termino ("HH:MM – HH:MM hrs"). */
export function formatHorarioEvento(inicio?: string, termino?: string): string {
  const i = formatHoraCorta(inicio);
  const t = formatHoraCorta(termino);
  if (!i && !t) return "A confirmar";
  return `${i ?? "?"} – ${t ?? "?"} hrs`;
}

/** Fecha y hora completas ("es-CL"), usado para sellos de aceptación/firma. */
export function formatFechaHora(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("es-CL");
}

export function resolveLogoUrl(empresa?: DatosEmpresa): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const logoPath = empresa?.logoUrl || "/images/Logo PNG.png";
  return logoPath.startsWith("http") ? logoPath : `${baseUrl}${logoPath.replace(/ /g, "%20")}`;
}

export interface PdfMetaRow {
  label: string;
  value: string;
}

/**
 * Cabecera compartida: logo real + datos de la empresa a la izquierda,
 * cuadro de folio (borde en accentColor, imitando el estilo de documentos
 * tributarios chilenos) + caja de metadatos a la derecha.
 */
export function PdfDocHeader({
  empresa,
  tipoDocumento,
  folio,
  metaRows,
  accentColor,
}: {
  empresa?: DatosEmpresa;
  tipoDocumento: string;
  folio: string;
  metaRows: PdfMetaRow[];
  accentColor: string;
}) {
  const razonSocial = empresa?.razonSocial || "Moiras Producciones";
  const rut = empresa?.rut || "77.796.206-K";
  const direccion = empresa?.direccion || "Santiago, Chile";
  const email = empresa?.email || "ventas@moirasproducciones.cl";
  const logo = resolveLogoUrl(empresa);

  return (
    <View style={pdfSharedStyles.headerRow}>
      <View style={{ maxWidth: "55%" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf/renderer, no es un <img> HTML */}
        <Image src={logo} style={pdfSharedStyles.logo} />
        <Text style={pdfSharedStyles.companyName}>{razonSocial}</Text>
        <Text style={pdfSharedStyles.companyInfo}>RUT: {rut}</Text>
        <Text style={pdfSharedStyles.companyInfo}>{direccion}</Text>
        <Text style={pdfSharedStyles.companyInfo}>{email}</Text>
        <Text style={pdfSharedStyles.companyInfo}>www.moirasproducciones.cl</Text>
      </View>

      <View>
        <View style={[pdfSharedStyles.folioBox, { borderColor: accentColor }]}>
          <Text style={[pdfSharedStyles.folioLabel, { color: accentColor }]}>{tipoDocumento}</Text>
          <Text style={[pdfSharedStyles.folioValue, { color: accentColor }]}>N° {folio}</Text>
        </View>
        <View style={pdfSharedStyles.metaBox}>
          {metaRows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                pdfSharedStyles.metaRow,
                idx < metaRows.length - 1 ? pdfSharedStyles.metaRowDivider : {},
              ]}
            >
              <Text style={pdfSharedStyles.metaLabel}>{row.label}</Text>
              <Text style={pdfSharedStyles.metaValue}>{row.value}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function PdfFooter({
  texto = "¿Preguntas? Escríbenos a ventas@moirasproducciones.cl",
  fixed,
  showPageNumbers,
}: {
  texto?: string;
  fixed?: boolean;
  showPageNumbers?: boolean;
}) {
  return (
    <View style={fixed ? pdfSharedStyles.footerFixed : pdfSharedStyles.footer} fixed={fixed}>
      <Text style={pdfSharedStyles.footerText}>{texto}</Text>
      {showPageNumbers && (
        <Text
          style={pdfSharedStyles.footerText}
          render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`}
        />
      )}
    </View>
  );
}

const IVA_RATE = 0.19;

/**
 * Desglose Subtotal Neto + IVA (19%) + Total, calculado hacia atrás desde un
 * monto final que ya incluye IVA (convención habitual al cotizarle a un
 * cliente final en Chile). Se usa igual en Cotización, Propuesta y Orden de
 * Compra para que los 3 documentos sean consistentes entre sí.
 */
export function PdfTotalsIva({
  montoConIva,
  brandColor,
  labelFinal = "Total",
  nota,
}: {
  montoConIva: number;
  brandColor: string;
  labelFinal?: string;
  nota?: string;
}) {
  const neto = Math.round(montoConIva / (1 + IVA_RATE));
  const iva = montoConIva - neto;
  const formatear = (v: number) =>
    new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", minimumFractionDigits: 0 }).format(v);

  return (
    <View style={pdfSharedStyles.totalsBlock}>
      <View style={pdfSharedStyles.totalsRow}>
        <Text style={pdfSharedStyles.totalsRowLabel}>Subtotal neto</Text>
        <Text style={pdfSharedStyles.totalsRowValue}>{formatear(neto)}</Text>
      </View>
      <View style={pdfSharedStyles.totalsRow}>
        <Text style={pdfSharedStyles.totalsRowLabel}>IVA (19%)</Text>
        <Text style={pdfSharedStyles.totalsRowValue}>{formatear(iva)}</Text>
      </View>
      <View style={pdfSharedStyles.totalsDivider}>
        <Text style={pdfSharedStyles.totalsFinalLabel}>{labelFinal}</Text>
        <Text style={[pdfSharedStyles.totalsFinalValue, { color: brandColor }]}>{formatear(montoConIva)}</Text>
      </View>
      {nota && (
        <Text
          style={{
            fontSize: 7.5,
            color: PDF_COLORS.mutedLight,
            textAlign: "right",
            marginTop: 8,
          }}
        >
          {nota}
        </Text>
      )}
    </View>
  );
}

/**
 * Pie tipo "firma de aceptación": quién emitió el documento (a la izquierda)
 * y un espacio para que el cliente acepte/firme (a la derecha), seguido de
 * un párrafo legal breve. Reemplaza al PdfFooter simple cuando el documento
 * requiere aceptación formal del cliente.
 */
export function PdfSignatureFooter({
  emisorNombre,
  emisorCargo,
  emisorEmpresa,
  receptorNombre,
  parrafo,
  timbreUrl,
  brandColor,
  aceptacion,
}: {
  emisorNombre: string;
  emisorCargo?: string;
  emisorEmpresa: string;
  receptorNombre: string;
  parrafo: string;
  /** URL del timbre digital de la productora. Si se entrega, se muestra sobre la línea del emisor. */
  timbreUrl?: string;
  brandColor?: string;
  /** Si el cliente ya aceptó (vía link), muestra el correo y la hora sobre la línea, en vez de pedir firma manual. */
  aceptacion?: { email: string; fecha: string };
}) {
  const conVerificacion = Boolean(timbreUrl || aceptacion);

  return (
    <View>
      <View style={pdfSharedStyles.signatureFooterRow}>
        <View style={pdfSharedStyles.signatureCol}>
          {conVerificacion && (
            <View style={pdfSharedStyles.signatureTopWrap}>
              {timbreUrl && (
                // eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf/renderer, no es un <img> HTML
                <Image src={timbreUrl} style={pdfSharedStyles.signatureTimbre} />
              )}
            </View>
          )}
          <View style={pdfSharedStyles.signatureColLine} />
          <Text style={pdfSharedStyles.signatureFooterName}>{emisorNombre}</Text>
          {emisorCargo && <Text style={pdfSharedStyles.signatureFooterMeta}>{emisorCargo}</Text>}
          <Text style={pdfSharedStyles.signatureFooterMeta}>{emisorEmpresa}</Text>
        </View>
        <View style={pdfSharedStyles.signatureCol}>
          {conVerificacion && (
            <View style={pdfSharedStyles.signatureTopWrap}>
              {aceptacion && (
                <View style={{ alignItems: "center" }}>
                  <Text style={[pdfSharedStyles.signatureAceptadaTitulo, { color: brandColor || PDF_COLORS.brand }]}>
                    ✓ Cotización aprobada
                  </Text>
                  <Text style={pdfSharedStyles.signatureFooterMeta}>Email: {aceptacion.email}</Text>
                  <Text style={pdfSharedStyles.signatureFooterMeta}>Hora: {aceptacion.fecha}</Text>
                </View>
              )}
            </View>
          )}
          <View style={pdfSharedStyles.signatureColLine} />
          <Text style={pdfSharedStyles.signatureFooterName}>{aceptacion ? "Cliente" : "Aceptación de cliente"}</Text>
          {!aceptacion && <Text style={pdfSharedStyles.signatureFooterMeta}>Firma y RUT del representante</Text>}
          <Text style={[pdfSharedStyles.signatureFooterMeta, { fontWeight: 700, marginTop: 2 }]}>
            {receptorNombre.toUpperCase()}
          </Text>
        </View>
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: PDF_COLORS.border, paddingTop: 8 }}>
        <Text style={pdfSharedStyles.signatureFooterParrafo}>{parrafo}</Text>
      </View>
    </View>
  );
}
