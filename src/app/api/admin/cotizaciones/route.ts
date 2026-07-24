import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { resolverOCrearCliente } from "@/lib/clientes/resolverOCrear";
import { TELEFONO_CL_REGEX, HORA_REGEX } from "@/lib/validaciones/cotizacion";

/**
 * Creación manual de una solicitud desde el panel (ej. cliente llamó por
 * teléfono). Ruta separada de /api/cotizaciones (POST público) porque esa
 * ruta tiene honeypot/rate-limit/Turnstile — mecanismos anti-spam que no
 * aplican a un usuario ya autenticado con permiso leads:create.
 *
 * Decisión #8: no se inserta fila en `consentimientos` — no se finge un
 * consentimiento web que nunca ocurrió. El consentimiento real se resuelve
 * más adelante, en el flujo de firma del contrato.
 */
const crearManualSchema = z
  .object({
    tipo_evento: z.enum(["boda", "graduacion", "cumpleanos", "corporativo", "otro"]),
    fecha_evento: z.string().min(1),
    hora_inicio: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
    hora_termino: z.string().regex(HORA_REGEX, "Formato de hora inválido, usa HH:MM"),
    lugar_evento: z.string().min(1),
    region: z.string().min(1),
    nombre_cliente: z.string().min(1),
    nombre_pareja: z.string().optional(),
    email: z.string().email(),
    telefono: z.string().regex(TELEFONO_CL_REGEX, "Formato de teléfono inválido, usa +56 9 1234 5678"),
    num_invitados: z.number().int().positive(),
    servicios: z.array(z.string()).min(1),
    descripcion: z.string().optional(),
    como_conocio: z.string().optional(),
    presupuesto_estimado: z.string().optional(),
    notas_internas: z.string().optional(),
    asignado_a: z.string().uuid().nullable().optional(),
  })
  .strict();

export async function POST(request: Request) {
  const permiso = await requirePermission("leads", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear solicitudes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = crearManualSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { notas_internas, asignado_a, ...datosEvento } = parsed.data;
  const admin = createAdminClient();

  let clienteId: string;
  try {
    clienteId = await resolverOCrearCliente(admin, {
      nombre_cliente: datosEvento.nombre_cliente,
      nombre_pareja: datosEvento.nombre_pareja,
      email: datosEvento.email,
      telefono: datosEvento.telefono,
    });
  } catch (err) {
    console.error("Error resolviendo cliente:", err);
    return NextResponse.json({ error: "No se pudo procesar el cliente" }, { status: 500 });
  }

  const { data: inserted, error } = await admin
    .from("cotizaciones")
    .insert({
      ...datosEvento,
      cliente_id: clienteId,
      origen: "manual",
      estado: "nueva",
      notas_internas: notas_internas || undefined,
      asignado_a: asignado_a || null,
    })
    .select("id, folio")
    .single();

  if (error || !inserted) {
    console.error("Error creando solicitud manual:", error);
    return NextResponse.json({ error: "No se pudo crear la solicitud" }, { status: 500 });
  }

  await admin.from("actividades").insert({
    entidad_tipo: "lead",
    entidad_id: inserted.id,
    cliente_id: clienteId,
    tipo: "lead_creado_manual",
    actor_tipo: "usuario",
    actor_id: permiso.userId,
    datos: { origen: "manual", tipo_evento: datosEvento.tipo_evento },
  });

  return NextResponse.json({ success: true, id: inserted.id, folio: inserted.folio }, { status: 201 });
}
