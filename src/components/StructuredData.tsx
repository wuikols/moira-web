import { getConfiguracionSitio } from "@/lib/config-sitio";
import { telefonoWhatsappCL } from "@/lib/utils";
import Script from "next/script";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.moirasproducciones.cl";

/**
 * Le explica a Google (y a otros buscadores) qué tipo de negocio es este
 * sitio, para que pueda mostrar más detalle en los resultados de búsqueda
 * (nombre, rubro, contacto, redes sociales).
 */
export default async function StructuredData() {
  const config = await getConfiguracionSitio();
  const WA = telefonoWhatsappCL(config?.telefono);

  const data = {
    "@context": "https://schema.org",
    "@type": "EventPlanner",
    name: config?.nombre_comercial ?? "Moiras Producciones",
    description:
      "Producción integral de bodas, cumpleaños, graduaciones y eventos corporativos en todo Chile.",
    url: SITE_URL,
    logo: `${SITE_URL}/images/Favicon.png`,
    image: `${SITE_URL}/images/hero-matrimonio-v2.png`,
    email: config?.email_contacto ?? "ventas@moirasproducciones.cl",
    telephone: `+${WA}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: config?.direccion ?? undefined,
      addressLocality: config?.comuna ?? "Santiago",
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
    <Script
      id="structured-data"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
