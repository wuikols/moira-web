import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://moirasproducciones.cl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/propuesta", "/contrato"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
