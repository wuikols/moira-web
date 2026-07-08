import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { z } from "zod";

const blockSchema = z.object({
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Formato de fecha inválido (debe ser YYYY-MM-DD)"),
  motivo: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: "No autorizado para modificar la agenda" },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: { user } } = await admin.auth.getUser();

  const { error } = await admin.from("dias_bloqueados").insert({
    fecha: parsed.data.fecha,
    motivo: parsed.data.motivo || null,
    created_by: user?.id,
  });

  if (error) {
    console.error("Error bloqueando día:", error);
    if (error.code === "23505") { // Unique violation
      return NextResponse.json({ error: "Este día ya está bloqueado" }, { status: 400 });
    }
    return NextResponse.json({ error: "No se pudo bloquear el día" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const permiso = await requirePermission("proyectos", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: "No autorizado para modificar la agenda" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const fecha = searchParams.get("fecha");

  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return NextResponse.json({ error: "Fecha inválida o no proporcionada" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("dias_bloqueados").delete().eq("fecha", fecha);

  if (error) {
    console.error("Error desbloqueando día:", error);
    return NextResponse.json({ error: "No se pudo desbloquear el día" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
