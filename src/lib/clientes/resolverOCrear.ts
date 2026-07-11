import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Busca un cliente existente por email (deduplicación básica); si no existe,
 * lo crea. Compartido entre el POST público del cotizador y la creación
 * manual de solicitudes desde el panel, para no divergir la lógica.
 */
export async function resolverOCrearCliente(
  admin: SupabaseClient,
  datos: { nombre_cliente: string; nombre_pareja?: string; email: string; telefono: string }
): Promise<string> {
  const { data: clienteExistente, error: buscarError } = await admin
    .from("clientes")
    .select("id")
    .ilike("email", datos.email)
    .maybeSingle();

  if (buscarError) {
    throw new Error("No se pudo buscar el cliente");
  }

  if (clienteExistente?.id) {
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
    })
    .select("id")
    .single();

  if (crearError || !nuevoCliente) {
    throw new Error("No se pudo crear el cliente");
  }

  return nuevoCliente.id as string;
}
