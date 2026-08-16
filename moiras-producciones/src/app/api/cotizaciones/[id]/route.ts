import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requirePermission, requireAdmin } from "@/lib/crm/auth";
import { TELEFONO_CL_REGEX, HORA_REGEX } from "@/lib/validaciones/cotizacion";
import { borrarCotizacionCascada } from "@/lib/crm/borrado-cascada";

/**
 * Allowlist estricta (decisión #6): todos los campos del evento son
 * editables, pero .strict() rechaza cualquier campo no listado acá —
 * incluidos cliente_id, origen, archivo_pdf_url, id, created_at, updated_at,
 * y cualquier campo futuro que no deba tocarse desde este endpoint. No
 * existe un campo "consentimiento_aceptado" en esta tabla (ver
 * PLAN-d8b-cotizaciones.md §0.1) — la evidencia legal vive aparte, en
 * `consentimientos`, y esta ruta nunca la toca.
 */
const patchSchema = z
  .object({
    tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]).optional(),
    fecha_evento: z.string().min(1).optional(),
    hora_inicio: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM").optional(),
    hora_termino: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM").optional(),
    lugar_evento: z.string().min(1).optional(),
    region: z.string().min(1).optional(),
    nombre_cliente: z.string().min(1).optional(),
    nombre_pareja: z.string().optional(),
    email: z.string().email().optional(),
    telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678").optional(),
    num_invitados: z.number().int().positive().optional(),
    servicios: z.array(z.string()).min(1).optional(),
    descripcion: z.string().optional(),
    como_conocio: z.string().optional(),
    presupuesto_estimado: z.string().optional(),
    // Gestión interna — ya existía antes de D8b
    estado: z.enum(["nueva", "en_revision", "cotizacion_enviada", "ganada", "perdida"]).optional(),
    notas_internas: z.string().optional(),
    asignado_a: z.string().uuid().nullable().optional(),
  })
  .strict();

const deleteSchema = z.object({
  motivo: z.enum(["spam", "sin_avance"]).optional(),
  forzar: z.boolean().optional(),
  motivo_forzado: z.string().trim().min(1).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("leads", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar solicitudes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: actual, error: actualError } = await admin
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .single();

  if (actualError || !actual) {
    return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
  }

  const actualRecord = actual as Record<string, unknown>;
  const nuevoRecord = parsed.data as Record<string, unknown>;
  const camposModificados = Object.keys(parsed.data).filter(
    (campo) => JSON.stringify(actualRecord[campo]) !== JSON.stringify(nuevoRecord[campo])
  );

  const { data, error } = await admin
    .from("cotizaciones")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (camposModificados.length > 0) {
    // Resuelve "asignado_a" a un nombre legible en el momento de escribir
    // (no al leer) — si ese usuario cambia de nombre después, el historial
    // sigue reflejando el nombre que tenía en ese momento.
    const idsUsuarios = new Set<string>();
    if (camposModificados.includes("asignado_a")) {
      const anteriorId = actualRecord.asignado_a as string | null;
      const nuevoId = nuevoRecord.asignado_a as string | null;
      if (anteriorId) idsUsuarios.add(anteriorId);
      if (nuevoId) idsUsuarios.add(nuevoId);
    }
    const nombresUsuarios = new Map<string, string>();
    if (idsUsuarios.size > 0) {
      const { data: usuarios } = await admin
        .from("usuarios_crm")
        .select("id, nombre_completo")
        .in("id", Array.from(idsUsuarios));
      for (const u of usuarios ?? []) {
        nombresUsuarios.set(u.id, u.nombre_completo);
      }
    }

    const cambios = camposModificados.map((campo) => {
      if (campo === "asignado_a") {
        const anteriorId = actualRecord.asignado_a as string | null;
        const nuevoId = nuevoRecord.asignado_a as string | null;
        return {
          campo,
          anterior: anteriorId,
          nuevo: nuevoId,
          anterior_label: anteriorId ? nombresUsuarios.get(anteriorId) ?? "Usuario eliminado" : "Sin asignar",
          nuevo_label: nuevoId ? nombresUsuarios.get(nuevoId) ?? "Usuario eliminado" : "Sin asignar",
        };
      }
      return { campo, anterior: actualRecord[campo], nuevo: nuevoRecord[campo] };
    });

    await admin.from("actividades").insert({
      entidad_tipo: "lead",
      entidad_id: id,
      tipo: "lead_editado",
      actor_tipo: "usuario",
      actor_id: permiso.userId,
      datos: { cambios },
    });
  }

  return NextResponse.json({ data });
}

export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const parsedBody = deleteSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Falta indicar el motivo de la eliminación." },
      { status: 400 }
    );
  }
  const { motivo, forzar, motivo_forzado } = parsedBody.data;

  // Borrado forzado: destruye también propuestas/contratos (aunque estén
  // firmados) y todo lo que cuelga de ellos. A propósito solo Administrador
  // puede — el resto del CRM usa requirePermission, esto usa requireAdmin
  // porque salta las guardas legales normales (ver borrado-cascada.ts).
  if (forzar) {
    const permisoAdmin = await requireAdmin();
    if (!permisoAdmin.ok) {
      return NextResponse.json(
        { error: permisoAdmin.status === 401 ? "No autorizado" : "Solo el Administrador puede forzar esta eliminación" },
        { status: permisoAdmin.status }
      );
    }
    if (!motivo_forzado) {
      return NextResponse.json({ error: "Indica el motivo de la eliminación forzada" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: cot } = await admin.from("cotizaciones").select("id, cliente_id").eq("id", id).maybeSingle();
    if (!cot) {
      return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
    }

    await borrarCotizacionCascada(admin, id);

    if (cot.cliente_id) {
      await admin.from("actividades").insert({
        entidad_tipo: "cliente",
        entidad_id: cot.cliente_id,
        cliente_id: cot.cliente_id,
        tipo: "lead_eliminado_forzado",
        actor_tipo: "usuario",
        actor_id: permisoAdmin.userId,
        datos: { cotizacion_id: id, motivo: motivo_forzado },
      });
    }

    return NextResponse.json({ success: true });
  }

  const permiso = await requirePermission("leads", "delete");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para eliminar solicitudes" },
      { status: permiso.status }
    );
  }
  if (!motivo) {
    return NextResponse.json({ error: "Falta indicar el motivo de la eliminación." }, { status: 400 });
  }

  const admin = createAdminClient();

  const { data: cot, error: cotError } = await admin
    .from("cotizaciones")
    .select("estado, origen")
    .eq("id", id)
    .single();

  if (cotError || !cot) {
    return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
  }

  // Decisión #7: solo elegible si nunca avanzó de estado.
  if (cot.estado !== "nueva") {
    return NextResponse.json(
      { error: "Solo se pueden eliminar solicitudes que sigan en estado 'Nueva'. Usa el selector de Estado para marcarla como 'Perdida'." },
      { status: 409 }
    );
  }

  const { count: propuestasCount } = await admin
    .from("propuestas")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  if (propuestasCount && propuestasCount > 0) {
    return NextResponse.json(
      { error: "No se puede eliminar: esta solicitud ya tiene una cotización (propuesta) asociada." },
      { status: 409 }
    );
  }

  const { count: contratosCount } = await admin
    .from("contratos")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  if (contratosCount && contratosCount > 0) {
    return NextResponse.json(
      { error: "No se puede eliminar: esta solicitud ya tiene un contrato asociado." },
      { status: 409 }
    );
  }

  const { count: proyectosCount } = await admin
    .from("proyectos")
    .select("id", { count: "exact", head: true })
    .eq("cotizacion_id", id);

  if (proyectosCount && proyectosCount > 0) {
    return NextResponse.json(
      { error: "No se puede eliminar: esta solicitud ya tiene un proyecto asociado." },
      { status: 409 }
    );
  }

  // Decisión #7/#6.1: una solicitud que llegó por la web real tiene
  // consentimiento registrado (Ley 21.719) — solo se destruye esa evidencia
  // cuando el motivo confirmado es spam. Cualquier otro caso con origen web
  // se bloquea y se sugiere "Marcar como perdida" en su lugar.
  if (cot.origen === "web_cotizador" && motivo !== "spam") {
    return NextResponse.json(
      {
        error:
          "Esta solicitud llegó por el formulario web y tiene consentimiento registrado. Solo se puede eliminar de verdad marcándola como spam — de lo contrario, usa 'Marcar como perdida'.",
      },
      { status: 409 }
    );
  }

  // Sin FK con cascada hacia cotizaciones — hay que limpiarla antes de borrar
  // el lead, o la eliminación falla por integridad referencial.
  await admin.from("consentimientos").delete().eq("lead_id", id);

  const { error } = await admin.from("cotizaciones").delete().eq("id", id);

  if (error) {
    console.error("Error eliminando solicitud:", error);
    return NextResponse.json({ error: "No se pudo eliminar" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: id,
    tipo: "lead_eliminado",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { motivo },
  });

  return NextResponse.json({ success: true });
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("cotizaciones")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({ data });
}
