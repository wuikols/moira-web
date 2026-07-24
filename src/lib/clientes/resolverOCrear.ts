import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Busca un cliente existente por email (deduplicación básica); si no existe,
 * lo crea. Compartido entre el POST público del cotizador y la creación
 * manual de solicitudes desde el panel, para no divergir la lógica.
 */
export async function resolverOCrearCliente(
  admin: SupabaseClient,
  datos: {
    nombre_cliente: string;
    nombre_pareja?: string;
    email: string;
    telefono: string;
    rut?: string;
    razon_social?: string;
    giro?: string;
    direccion?: string;
  }
): Promise<string> {
  const { data: clienteExistente, error: buscarError } = await admin
    .from("clientes")
    .select("id, rut, razon_social, giro, direccion")
    .ilike("email", datos.email)
    .maybeSingle();

  if (buscarError) {
    throw new Error("No se pudo buscar el cliente");
  }

  if (clienteExistente?.id) {
    // Completa campos que falten (ej. el cliente ya existía por email de una
    // Solicitud anterior sin RUT, y ahora el bot lo consiguió) — nunca pisa
    // un dato que el cliente ya tenía cargado.
    const actualizacion: Record<string, string> = {};
    if (datos.rut && !clienteExistente.rut) actualizacion.rut = datos.rut;
    if (datos.razon_social && !clienteExistente.razon_social) actualizacion.razon_social = datos.razon_social;
    if (datos.giro && !clienteExistente.giro) actualizacion.giro = datos.giro;
    if (datos.direccion && !clienteExistente.direccion) actualizacion.direccion = datos.direccion;

    if (Object.keys(actualizacion).length > 0) {
      await admin.from("clientes").update(actualizacion).eq("id", clienteExistente.id);
    }

    return clienteExistente.id as string;
  }

  const { data: nuevoCliente, error: crearError } = await admin
    .from("clientes")
    .insert({
      tipo: "persona",
      nombre: datos.nombre_cliente,
      nombre_pareja: datos.nombre_pareja || null,
      email: datos.email,
      telefono: datos.telefono,
      rut: datos.rut || null,
      razon_social: datos.razon_social || null,
      giro: datos.giro || null,
      direccion: datos.direccion || null,
    })
    .select("id")
    .single();

  if (crearError || !nuevoCliente) {
    throw new Error("No se pudo crear el cliente");
  }

  return nuevoCliente.id as string;
}
