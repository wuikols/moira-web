import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";

const patchSchema = z.object({
  contenido: z.string().trim().min(1),
});

type Params = { params: Promise<{ id: string }> };

/**
 * Corrige el texto de un mensaje ya guardado (típicamente uno del bot con un
 * error de tipeo/gramática). Solo corrige el registro histórico — no
 * reenvía nada al cliente, que ya recibió el mensaje original por WhatsApp.
 */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;

  const permiso = await requirePermission("whatsapp", "edit");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para editar WhatsApp" },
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
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("whatsapp_mensajes")
    .update({ contenido: parsed.data.contenido })
    .eq("id", id)
    .eq("direccion", "saliente");

  if (error) {
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
