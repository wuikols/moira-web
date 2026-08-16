import type { SupabaseClient } from "@supabase/supabase-js";
import { getConfiguracionSitio } from "@/lib/config-sitio";

export interface ContactoEjecutivo {
  nombre: string;
  email: string;
  telefono?: string;
}

async function equipoFallback(): Promise<ContactoEjecutivo> {
  const config = await getConfiguracionSitio();
  return {
    nombre: config?.nombre_comercial ? `Equipo ${config.nombre_comercial}` : "Equipo Moiras Producciones",
    email: process.env.EMAIL_EQUIPO ?? config?.email_contacto ?? "ventas@moirasproducciones.cl",
    telefono: config?.telefono ?? process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  };
}

/**
 * Contacto a mostrar en el correo de copia (aprobación/firma): el ejecutivo
 * asignado a la cotización si existe y sigue activo, con degradación al
 * contacto genérico del equipo en cualquier otro caso — nunca bloquea el
 * envío del correo principal.
 */
export async function resolverContactoEjecutivo(
  admin: SupabaseClient,
  asignadoA?: string | null
): Promise<ContactoEjecutivo> {
  const fallback = await equipoFallback();

  if (!asignadoA) return fallback;

  const { data } = await admin
    .from("usuarios_crm")
    .select("nombre_completo, email, celular, telefono_whatsapp, activo")
    .eq("id", asignadoA)
    .maybeSingle();

  if (!data || !data.activo || !data.email) return fallback;

  return {
    nombre: data.nombre_completo,
    email: data.email,
    telefono: data.celular || data.telefono_whatsapp || fallback.telefono,
  };
}
