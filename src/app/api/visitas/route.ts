import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";

const visitaSchema = z.object({
  session_id: z.string().uuid(),
  ruta: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = visitaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  }

  const admin = createAdminClient();
  await admin.from("visitas").insert({
    session_id: parsed.data.session_id,
    ruta: parsed.data.ruta,
  });

  return NextResponse.json({ ok: true });
}
