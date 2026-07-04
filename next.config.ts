import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Habilita SVG en next/image solo para nuestros propios assets locales de /public.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
