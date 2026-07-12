import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { TIPOS_NOTIFICABLES, resolverHrefsActividades } from "@/lib/crm/notificaciones";

const LIMITE = 20;

/**
 * "Cargar más" de la campanita de notificaciones (Etapa D9, decisión #5).
 * Usa el cliente de sesión (no admin/service-role) — RLS aplica igual que
 * en la carga inicial de layout.tsx, solo exige sesión autenticada, no un
 * permiso especial nuevo.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const before = searchParams.get("before");

  let query = supabase
    .from("actividades")
    .select("id, tipo, entidad_tipo, entidad_id, datos, created_at")
    .in("tipo", TIPOS_NOTIFICABLES)
    .order("created_at", { ascending: false })
    .limit(LIMITE);

  if (before) {
    query = query.lt("created_at", before);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const conHref = await resolverHrefsActividades(data ?? [], supabase);
  return NextResponse.json({ data: conHref });
}
