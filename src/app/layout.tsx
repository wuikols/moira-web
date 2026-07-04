import type { Metadata } from "next";
import { Urbanist, Plus_Jakarta_Sans, Caveat } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import SileoToaster from "@/components/sileo-toaster";
import StructuredData from "@/components/StructuredData";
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

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      className={`${urbanist.variable} ${jakarta.variable} ${caveat.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <StructuredData />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <SileoToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
