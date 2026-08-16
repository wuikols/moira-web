import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { isValidRutCL, formatRutCL, isValidTelefonoCL } from "@/lib/utils";

export async function GET() {
  const permiso = await requirePermission("clientes", "read");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para ver clientes" },
      { status: permiso.status }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("clientes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error listando clientes:", error);
    return NextResponse.json({ error: "No se pudo cargar la lista" }, { status: 500 });
  }

  return NextResponse.json({ clientes: data ?? [] });
}

const clienteSchema = z.object({
  tipo: z.enum(["persona", "empresa"]).default("persona"),
  nombre: z.string().trim().optional(),
  razon_social: z.string().trim().optional(),
  rut: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isValidRutCL(v), "El RUT ingresado no es válido"),
  giro: z.string().trim().optional(),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  telefono: z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido").optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("clientes", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear clientes" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = clienteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos inválidos" },
      { status: 400 }
    );
  }

  if (!parsed.data.nombre && !parsed.data.razon_social) {
    return NextResponse.json({ error: "Ingresa un nombre o razón social" }, { status: 400 });
  }

  const datos: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.rut) datos.rut = formatRutCL(parsed.data.rut);
  if (parsed.data.email === "") datos.email = null;

  const admin = createAdminClient();
  const { data, error } = await admin.from("clientes").insert(datos).select("id").single();

  if (error) {
    console.error("Error creando cliente:", error);
    return NextResponse.json({ error: "No se pudo crear" }, { status: 500 });
  }

  return NextResponse.json({ success: true, id: data.id });
}
