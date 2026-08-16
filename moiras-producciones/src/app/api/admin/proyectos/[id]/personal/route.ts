import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const asignarSchema = z.object({
  freelancer_id: z.string().uuid(),
  rol_en_evento: z.string().trim().min(1),
  tarifa_acordada: z.number().min(0).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id: proyectoId } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar el proyecto" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = asignarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  const { data: proyecto, error: proyectoError } = await admin
    .from("proyectos")
    .select("id, fecha_evento")
    .eq("id", proyectoId)
    .single();

  if (proyectoError || !proyecto) {
    return NextResponse.json({ error: "Proyecto no encontrado" }, { status: 404 });
  }

  const { error: insertError } = await admin.from("proyecto_personal").insert({
    proyecto_id: proyectoId,
    freelancer_id: parsed.data.freelancer_id,
    rol_en_evento: parsed.data.rol_en_evento,
    tarifa_acordada: parsed.data.tarifa_acordada,
  });

  if (insertError) {
    console.error("Error asignando freelancer:", insertError);
    return NextResponse.json({ error: "No se pudo asignar" }, { status: 500 });
  }

  // Aviso no bloqueante: mismo freelancer ya asignado a otro proyecto con la misma fecha de evento.
  let warning: string | undefined;
  const { data: otrasAsignaciones } = await admin
    .from("proyecto_personal")
    .select("proyecto_id, proyecto:proyectos(id, nombre, fecha_evento)")
    .eq("freelancer_id", parsed.data.freelancer_id)
    .neq("proyecto_id", proyectoId);

  const choque = (otrasAsignaciones ?? []).find((a) => {
    const p = a.proyecto as unknown as { fecha_evento?: string } | null;
    return p?.fecha_evento === proyecto.fecha_evento;
  });

  if (choque) {
    const p = choque.proyecto as unknown as { nombre?: string };
    warning = `Este freelancer ya está asignado a otro proyecto (${p?.nombre ?? "sin nombre"}) el mismo día.`;
  }

  return NextResponse.json({ success: true, warning });
}
