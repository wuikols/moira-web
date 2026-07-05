import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const plantillaSchema = z.object({
  nombre: z.string().trim().min(1),
  idioma: z.string().trim().min(1).default("es"),
  categoria: z.string().trim().optional(),
  estado_aprobacion: z.enum(["pendiente", "aprobada", "rechazada"]).default("pendiente"),
  cuerpo: z.string().trim().min(1),
  variables: z.array(z.string()).default([]),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("whatsapp", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear plantillas" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = plantillaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.from("whatsapp_plantillas").insert(parsed.data);

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "Ya existe una plantilla con ese nombre" }, { status: 409 });
    }
    console.error("Error creando plantilla de WhatsApp:", error);
    return NextResponse.json({ error: "No se pudo crear la plantilla" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
