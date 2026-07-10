import type { NextConfig } from "next";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://lh3.googleusercontent.com https://*.supabase.co",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com https://www.youtube.com https://player.vimeo.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Los 4 PDF del CRM cargan la fuente Inter desde node_modules en runtime
  // (path.join(process.cwd(), ...) en PdfBrand.tsx) en vez de un import
  // estático, así que Next no la rastrea sola para el bundle serverless de
  // Vercel — sin esto, los archivos .woff no viajan y el PDF falla con
  // ENOENT en producción (encontrado en runtime logs, afectaba desde el
  // 9 de julio).
  outputFileTracingIncludes: {
    "/api/pdf/**/*": ["./node_modules/@fontsource/inter/files/**/*"],
  },
  images: {
    // Habilita SVG en next/image solo para nuestros propios assets locales de /public.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      // Fotos de perfil de Google (login con cuenta de Workspace) en el header del admin.
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // Imágenes subidas al bucket público `imagenes` de Supabase Storage
      // (portafolio, bodega, slider de inicio, logo).
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;
