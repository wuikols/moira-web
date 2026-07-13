import type { Metadata } from "next";
import { Urbanist, Plus_Jakarta_Sans, Caveat } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import SileoToaster from "@/components/sileo-toaster";
import StructuredData from "@/components/StructuredData";
import { getConfiguracionSitio } from "@/lib/config-sitio";
import { getPaleta, cssParaPaleta, PALETA_DEFAULT_SLUG, esHexValido } from "@/config/paletas";
import "sileo/styles.css";
import "./globals.css";

const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
  style: ["normal", "italic"],
  weight: ["500", "600", "700", "800", "900"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const caveat = Caveat({
  variable: "--font-script",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Moiras Producciones, Bodas y Eventos en Chile",
    template: "%s | Moiras Producciones",
  },
  description:
    "Producción integral de bodas y graduaciones en Chile. Cobertura fotográfica, video cinematográfico, decoración y coordinación de eventos.",
  keywords: ["bodas chile", "fotografía matrimonios", "producción eventos", "graduaciones"],
  authors: [{ name: "Moiras Producciones" }],
  creator: "Moiras Producciones",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ),
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "Moiras Producciones",
    images: [
      {
        url: "/images/cta-banner-v2.png",
        width: 2048,
        height: 1152,
        alt: "Moiras Producciones — Bodas y eventos en Chile",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
  },
};

/**
 * Overrides de paleta configurados desde el panel (Ajustes → Empresa y sitio).
 * Solo genera CSS si la configuración difiere del preset por defecto — con la
 * paleta original no se inyecta nada y el sitio usa los tokens de globals.css.
 */
async function cssPersonalizado(): Promise<string | null> {
  const config = await getConfiguracionSitio();
  if (!config) return null;

  if (config.paleta_custom) {
    const { primary, secondary, accent } = config.paleta_custom;
    if (esHexValido(primary) && esHexValido(secondary) && esHexValido(accent)) {
      const colores = { primary, secondary, accent };
      return cssParaPaleta(colores, colores);
    }
  }

  if (config.paleta_preset && config.paleta_preset !== PALETA_DEFAULT_SLUG) {
    const preset = getPaleta(config.paleta_preset);
    if (preset) return cssParaPaleta(preset.claro, preset.oscuro);
  }

  return null;
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const paletaCss = await cssPersonalizado();

  return (
    <html
      lang="es"
      className={`${urbanist.variable} ${jakarta.variable} ${caveat.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <StructuredData />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {paletaCss && <style id="paleta-sitio" dangerouslySetInnerHTML={{ __html: paletaCss }} />}
          {children}
          <SileoToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
