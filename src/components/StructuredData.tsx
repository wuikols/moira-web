const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";
const WA = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "56912345678";

/**
 * Le explica a Google (y a otros buscadores) qué tipo de negocio es este
 * sitio, para que pueda mostrar más detalle en los resultados de búsqueda
 * (nombre, rubro, contacto, redes sociales).
 */
export default function StructuredData() {
  const data = {
    "@context": "https://schema.org",
    "@type": "EventPlanner",
    name: "Moiras Producciones",
    description:
      "Producción integral de bodas, cumpleaños, graduaciones y eventos corporativos en todo Chile.",
    url: SITE_URL,
    logo: `${SITE_URL}/images/Favicon.png`,
    image: `${SITE_URL}/images/hero-matrimonio-v2.png`,
    email: "ventas@moirasproducciones.cl",
    telephone: `+${WA}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Santiago",
      addressCountry: "CL",
    },
    areaServed: {
      "@type": "Country",
      name: "Chile",
    },
    sameAs: [
      "https://instagram.com/moirasproducciones",
      "https://facebook.com/moirasproducciones",
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
