import type { SupabaseClient } from "@supabase/supabase-js";

export interface ContactoEjecutivo {
  nombre: string;
  email: string;
  telefono?: string;
}

const EQUIPO_FALLBACK: ContactoEjecutivo = {
  nombre: "Equipo Moiras Producciones",
  email: process.env.EMAIL_EQUIPO ?? "ventas@moirasproducciones.cl",
  telefono: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
};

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
  if (!asignadoA) return EQUIPO_FALLBACK;

  const { data } = await admin
    .from("usuarios_crm")
    .select("nombre_completo, email, celular, telefono_whatsapp, activo")
    .eq("id", asignadoA)
    .maybeSingle();

  if (!data || !data.activo || !data.email) return EQUIPO_FALLBACK;

  return {
    nombre: data.nombre_completo,
    email: data.email,
    telefono: data.celular || data.telefono_whatsapp || EQUIPO_FALLBACK.telefono,
  };
}
