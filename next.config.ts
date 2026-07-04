import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Habilita SVG en next/image solo para nuestros propios assets locales de /public.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // Fotos de perfil de Google (login con cuenta de Workspace) en el header del admin.
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
};

export default nextConfig;
