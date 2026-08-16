import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { CONFIG_SITIO_TAG } from "@/lib/config-sitio";

const bodySchema = z.object({ pausado: z.boolean() });

/** Pausa o reactiva el bot de IA para TODAS las conversaciones de WhatsApp
 *  a la vez, sin tocar el modo individual de cada una — al reactivar, cada
 *  conversación vuelve a comportarse según su propio modo (agente_ia/humano). */
export async function PATCH(request: Request) {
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

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("configuracion_sitio")
    .update({ bot_pausado_global: parsed.data.pausado })
    .eq("id", 1);

  if (error) {
    console.error("Error guardando pausa global del bot:", error);
    return NextResponse.json({ error: "No se pudo guardar" }, { status: 500 });
  }

  revalidateTag(CONFIG_SITIO_TAG, "max");
  return NextResponse.json({ success: true });
}
