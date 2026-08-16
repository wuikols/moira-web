import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Se ejecuta justo después de que el cliente firma el contrato: abre el
 * proyecto operativo y su ficha técnica inicial (copiada de los ítems de la
 * propuesta aprobada), y marca la cotización como ganada. La Fase 4
 * construye encima de la ficha técnica (proveedores, RFQs, órdenes de
 * compra) — acá solo se deja el esqueleto.
 */
export async function crearProyectoYOciDesdeContrato(
  admin: SupabaseClient,
  contratoId: string
) {
  const { data: contrato, error: contratoError } = await admin
    .from("contratos")
    .select("id, cotizacion_id, propuesta_id, ficha_tecnica_id")
    .eq("id", contratoId)
    .single();

  if (contratoError || !contrato) {
    throw new Error("Contrato no encontrado al crear el proyecto");
  }

  if (!contrato.ficha_tecnica_id) {
    throw new Error("El contrato no tiene una Ficha Técnica del Evento asociada");
  }

  const { data: cotizacion, error: cotizacionError } = await admin
    .from("cotizaciones")
    .select("id, cliente_id, tipo_evento, fecha_evento, lugar_evento, nombre_cliente, nombre_pareja")
    .eq("id", contrato.cotizacion_id)
    .single();

  if (cotizacionError || !cotizacion) {
    throw new Error("Cotización no encontrada al crear el proyecto");
  }

  const nombreProyecto = `${cotizacion.tipo_evento} — ${cotizacion.nombre_cliente}${
    cotizacion.nombre_pareja ? ` & ${cotizacion.nombre_pareja}` : ""
  }`;

  const { data: proyecto, error: proyectoError } = await admin
    .from("proyectos")
    .insert({
      contrato_id: contrato.id,
      cotizacion_id: cotizacion.id,
      cliente_id: cotizacion.cliente_id,
      nombre: nombreProyecto,
      tipo_evento: cotizacion.tipo_evento,
      fecha_evento: cotizacion.fecha_evento,
      lugar_evento: cotizacion.lugar_evento,
    })
    .select("id")
    .single();

  if (proyectoError || !proyecto) {
    throw new Error("No se pudo crear el proyecto");
  }

  // Sincronizar con Google Calendar si está configurado
  if (cotizacion.fecha_evento) {
    try {
      const { syncProyectoToGoogleCalendar } = await import("@/lib/google-calendar");
      await syncProyectoToGoogleCalendar({
        id: proyecto.id,
        nombre: nombreProyecto,
        fecha_evento: cotizacion.fecha_evento,
        lugar_evento: cotizacion.lugar_evento ?? "",
        tipo_evento: cotizacion.tipo_evento,
      });
    } catch (err) {
      console.error("Error al sincronizar con Google Calendar en automatización:", err);
    }
  }

  const { data: oci, error: ociError } = await admin
    .from("oci")
    .insert({ proyecto_id: proyecto.id, ficha_tecnica_id: contrato.ficha_tecnica_id })
    .select("id")
    .single();

  if (ociError || !oci) {
    throw new Error("No se pudo crear la ficha técnica operativa del proyecto");
  }

  const { data: fichaItems } = await admin
    .from("ficha_tecnica_items")
    .select("descripcion, cantidad, precio_unitario, orden")
    .eq("ficha_tecnica_id", contrato.ficha_tecnica_id);

  if (fichaItems?.length) {
    await admin.from("oci_items").insert(
      fichaItems.map((it) => ({
        oci_id: oci.id,
        descripcion: it.descripcion,
        cantidad: it.cantidad,
        precio_unitario_estimado: it.precio_unitario,
        orden: it.orden,
      }))
    );
  }

  await admin.from("cotizaciones").update({ estado: "ganada" }).eq("id", cotizacion.id);

  return { proyectoId: proyecto.id as string };
}
