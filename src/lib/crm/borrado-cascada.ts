import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Borrado en cascada para Contratos/Solicitudes/Clientes desde el panel
 * (solo Administrador, ver requireAdmin() en las rutas que llaman a estas
 * funciones). El orden de cada paso respeta las FK `NO ACTION` de la base
 * (documentado en PLAN-ficha-tecnica-evento.md y confirmado a mano vía SQL
 * antes de escribir esto) — invertir el orden hace fallar el borrado por
 * integridad referencial.
 *
 * Todas reciben el admin client (service role, ignora RLS) porque el
 * permiso ya se validó en la ruta que las invoca.
 */

async function eliminarProyectosDeContrato(admin: SupabaseClient, contratoId: string) {
  const { data: proyectos } = await admin
    .from("proyectos")
    .select("id")
    .eq("contrato_id", contratoId);

  for (const proyecto of proyectos ?? []) {
    await admin.from("ordenes_compra").delete().eq("proyecto_id", proyecto.id);

    const { data: rfqs } = await admin.from("rfqs").select("id").eq("proyecto_id", proyecto.id);
    const rfqIds = (rfqs ?? []).map((r) => r.id);
    if (rfqIds.length > 0) {
      await admin.from("rfq_items").delete().in("rfq_id", rfqIds);
      await admin.from("rfqs").delete().in("id", rfqIds);
    }

    await admin.from("oci").delete().eq("proyecto_id", proyecto.id);
    await admin.from("actividades").delete().eq("entidad_id", proyecto.id).eq("entidad_tipo", "proyecto");
    await admin.from("proyecto_personal").delete().eq("proyecto_id", proyecto.id);
    await admin.from("proyectos").delete().eq("id", proyecto.id);
  }
}

/** Borra un Contrato y todo lo que cuelga de él (firmas, proyecto/OCI/RFQ/OC asociados). */
export async function borrarContratoCascada(admin: SupabaseClient, contratoId: string) {
  await admin.from("firmas").delete().eq("contrato_id", contratoId);
  await eliminarProyectosDeContrato(admin, contratoId);
  await admin.from("actividades").delete().eq("entidad_id", contratoId).eq("entidad_tipo", "contrato");

  // Descongela la Ficha Técnica del Evento asociada (si la hay) para que
  // pueda editarse y usarse de nuevo si se genera un contrato nuevo — el
  // contrato se borra, pero la ficha técnica (ítems/notas/plano) sigue viva.
  await admin
    .from("fichas_tecnicas")
    .update({ items_congelados_en: null })
    .eq("contrato_id", contratoId);

  await admin.from("contratos").delete().eq("id", contratoId);
}

/** Borra una Cotización (Solicitud) y todo lo que cuelga de ella: propuestas, contratos, ficha técnica. */
export async function borrarCotizacionCascada(admin: SupabaseClient, cotizacionId: string) {
  const { data: contratos } = await admin
    .from("contratos")
    .select("id")
    .eq("cotizacion_id", cotizacionId);

  for (const contrato of contratos ?? []) {
    await borrarContratoCascada(admin, contrato.id);
  }

  const { data: propuestas } = await admin
    .from("propuestas")
    .select("id")
    .eq("cotizacion_id", cotizacionId);
  const propuestaIds = (propuestas ?? []).map((p) => p.id);

  // fichas_tecnicas.propuesta_id es RESTRICT — debe borrarse antes que las propuestas.
  await admin.from("fichas_tecnicas").delete().eq("cotizacion_id", cotizacionId);

  if (propuestaIds.length > 0) {
    await admin.from("actividades").delete().in("entidad_id", propuestaIds).eq("entidad_tipo", "propuesta");
  }
  await admin.from("propuestas").delete().eq("cotizacion_id", cotizacionId);

  await admin.from("consentimientos").delete().eq("lead_id", cotizacionId);
  await admin.from("actividades").delete().eq("entidad_id", cotizacionId).eq("entidad_tipo", "lead");
  await admin.from("cotizaciones").delete().eq("id", cotizacionId);
}

/** Borra un Cliente y todas sus Solicitudes (con todo lo que cuelga de cada una). */
export async function borrarClienteCascada(admin: SupabaseClient, clienteId: string) {
  const { data: cotizaciones } = await admin
    .from("cotizaciones")
    .select("id")
    .eq("cliente_id", clienteId);

  for (const cotizacion of cotizaciones ?? []) {
    await borrarCotizacionCascada(admin, cotizacion.id);
  }

  await admin.from("mensajes_contacto").delete().eq("cliente_id", clienteId);
  await admin.from("actividades").delete().eq("cliente_id", clienteId);
  await admin.from("clientes").delete().eq("id", clienteId);
}

export interface ImpactoBorrado {
  contratos: number;
  propuestas: number;
  proyectos: number;
  fichasTecnicas: number;
  contratosFirmados: number;
}

/** Cuenta qué se va a borrar, para mostrarlo en el modal de confirmación antes de ejecutar. */
export async function calcularImpactoCotizacion(
  admin: SupabaseClient,
  cotizacionId: string
): Promise<ImpactoBorrado> {
  const [{ count: propuestas }, { count: contratos }, { count: fichasTecnicas }, { count: contratosFirmados }] =
    await Promise.all([
      admin.from("propuestas").select("id", { count: "exact", head: true }).eq("cotizacion_id", cotizacionId),
      admin.from("contratos").select("id", { count: "exact", head: true }).eq("cotizacion_id", cotizacionId),
      admin.from("fichas_tecnicas").select("id", { count: "exact", head: true }).eq("cotizacion_id", cotizacionId),
      admin
        .from("contratos")
        .select("id", { count: "exact", head: true })
        .eq("cotizacion_id", cotizacionId)
        .eq("estado", "firmado"),
    ]);

  const { data: contratoIds } = await admin.from("contratos").select("id").eq("cotizacion_id", cotizacionId);
  let proyectos = 0;
  if (contratoIds && contratoIds.length > 0) {
    const { count } = await admin
      .from("proyectos")
      .select("id", { count: "exact", head: true })
      .in("contrato_id", contratoIds.map((c) => c.id));
    proyectos = count ?? 0;
  }

  return {
    contratos: contratos ?? 0,
    propuestas: propuestas ?? 0,
    proyectos,
    fichasTecnicas: fichasTecnicas ?? 0,
    contratosFirmados: contratosFirmados ?? 0,
  };
}

export async function calcularImpactoContrato(admin: SupabaseClient, contratoId: string) {
  const [{ count: firmas }, { count: proyectos }, { data: contrato }] = await Promise.all([
    admin.from("firmas").select("id", { count: "exact", head: true }).eq("contrato_id", contratoId),
    admin.from("proyectos").select("id", { count: "exact", head: true }).eq("contrato_id", contratoId),
    admin.from("contratos").select("estado").eq("id", contratoId).maybeSingle(),
  ]);

  return {
    firmas: firmas ?? 0,
    proyectos: proyectos ?? 0,
    firmado: contrato?.estado === "firmado",
  };
}

export async function calcularImpactoCliente(admin: SupabaseClient, clienteId: string) {
  const { data: cotizaciones } = await admin.from("cotizaciones").select("id").eq("cliente_id", clienteId);
  const cotizacionIds = (cotizaciones ?? []).map((c) => c.id);

  if (cotizacionIds.length === 0) {
    return { cotizaciones: 0, contratos: 0, propuestas: 0, proyectos: 0, fichasTecnicas: 0, contratosFirmados: 0 };
  }

  interface ImpactoCliente extends ImpactoBorrado {
    cotizaciones: number;
  }

  const impactos = await Promise.all(cotizacionIds.map((id) => calcularImpactoCotizacion(admin, id)));
  return impactos.reduce<ImpactoCliente>(
    (acc, i) => ({
      cotizaciones: acc.cotizaciones + 1,
      contratos: acc.contratos + i.contratos,
      propuestas: acc.propuestas + i.propuestas,
      proyectos: acc.proyectos + i.proyectos,
      fichasTecnicas: acc.fichasTecnicas + i.fichasTecnicas,
      contratosFirmados: acc.contratosFirmados + i.contratosFirmados,
    }),
    { cotizaciones: 0, contratos: 0, propuestas: 0, proyectos: 0, fichasTecnicas: 0, contratosFirmados: 0 }
  );
}
