import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const proyectoSchema = z.object({
  estado: z.enum(["planificacion", "en_curso", "finalizado", "cancelado"]),
  productor_id: z.string().uuid().nullable().optional(),
  coordinador_id: z.string().uuid().nullable().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar proyectos" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = proyectoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("proyectos").update(parsed.data).eq("id", id);

  if (error) {
    console.error("Error actualizando proyecto:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  // Sincronización Google Calendar
  try {
    const { syncProyectoToGoogleCalendar, deleteProyectoFromGoogleCalendar } = await import("@/lib/google-calendar");
    if (parsed.data.estado === "cancelado") {
      await deleteProyectoFromGoogleCalendar(id);
    } else {
      const { data: proyecto } = await admin
        .from("proyectos")
        .select("id, nombre, fecha_evento, lugar_evento, tipo_evento")
        .eq("id", id)
        .single();
      
      if (proyecto && proyecto.fecha_evento) {
        await syncProyectoToGoogleCalendar({
          id: proyecto.id,
          nombre: proyecto.nombre,
          fecha_evento: proyecto.fecha_evento,
          lugar_evento: proyecto.lugar_evento ?? "",
          tipo_evento: proyecto.tipo_evento,
        });
      }
    }
  } catch (err) {
    console.error("Error al sincronizar Google Calendar en PATCH proyecto:", err);
  }

  return NextResponse.json({ success: true });
}
