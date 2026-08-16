import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import type { ConfiguracionSitio, RepresentanteLegal, CuentaBancaria } from "@/types";

export const CONFIG_SITIO_TAG = "config-sitio";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

/**
 * Configuración de empresa y sitio (fila única, editable desde
 * Ajustes → Empresa y sitio). Cacheada por tag: el PATCH de ajustes llama
 * revalidateTag(CONFIG_SITIO_TAG) y todos los consumidores (layout raíz,
 * Footer, Logo, PDFs) ven el cambio al instante sin pegarle a la base de
 * datos en cada request.
 */
export const getConfiguracionSitio = unstable_cache(
  async (): Promise<ConfiguracionSitio | null> => {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("configuracion_sitio")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("Error leyendo configuracion_sitio:", error);
      return null;
    }
    return data as ConfiguracionSitio | null;
  },
  ["configuracion-sitio"],
  { tags: [CONFIG_SITIO_TAG] }
);

/** URL pública de un archivo del bucket público `imagenes`. */
export function urlPublicaImagen(path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/imagenes/${path}`;
}

export interface LogosSitio {
  claro: string | null;
  oscuro: string | null;
}

export async function getLogosSitio(): Promise<LogosSitio> {
  const config = await getConfiguracionSitio();
  return {
    claro: config?.logo_claro_path ? urlPublicaImagen(config.logo_claro_path) : null,
    oscuro: config?.logo_oscuro_path ? urlPublicaImagen(config.logo_oscuro_path) : null,
  };
}

export interface DatosEmpresa {
  nombreComercial: string;
  razonSocial: string;
  rut: string;
  direccion?: string;
  comuna?: string;
  telefono?: string;
  email?: string;
  colores?: { primary: string; secondary: string; accent: string } | null;
  logoUrl?: string;
  representantesLegales: RepresentanteLegal[];
  cuentasBancarias: CuentaBancaria[];
}

/**
 * Datos legales de la empresa para documentos (contratos, PDFs, OCs).
 * Lee la base de datos primero y cae a las variables de entorno de la
 * Fase 3 como respaldo — nunca genera un documento con datos vacíos.
 */
export async function getDatosEmpresa(): Promise<DatosEmpresa | null> {
  const config = await getConfiguracionSitio();

  const razonSocial = config?.razon_social ?? process.env.PRODUCTORA_RAZON_SOCIAL;
  const rut = config?.rut ?? process.env.PRODUCTORA_RUT;

  if (!razonSocial || !rut) return null;

  return {
    nombreComercial: config?.nombre_comercial ?? "Moiras Producciones",
    razonSocial,
    rut,
    direccion: config?.direccion ?? undefined,
    comuna: config?.comuna ?? undefined,
    telefono: config?.telefono ?? undefined,
    email: config?.email_contacto ?? undefined,
    colores: config?.paleta_custom ?? null,
    logoUrl: config?.logo_claro_path ? urlPublicaImagen(config.logo_claro_path) : undefined,
    representantesLegales: config?.representantes_legales ?? [],
    cuentasBancarias: config?.cuentas_bancarias ?? [],
  };
}
