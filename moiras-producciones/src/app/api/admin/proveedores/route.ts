import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import { requirePermission } from "@/lib/crm/auth";
import { isValidRutCL, isValidTelefonoCL } from "@/lib/utils";
import { PROVEEDOR_TIPOS } from "@/types";

const proveedorSchema = z.object({
  nombre: z.string().trim().min(1),
  rut: z.string().trim().refine((v) => !v || isValidRutCL(v), "RUT inválido").optional(),
  tipo: z.enum(PROVEEDOR_TIPOS).optional(),
  rubro: z.string().trim().optional(),
  contacto_nombre: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal("")),
  telefonos: z.array(z.string().trim().refine((v) => !v || isValidTelefonoCL(v), "Teléfono inválido")).optional(),
  sitio_web: z.string().trim().url("Sitio web inválido").optional().or(z.literal("")),
  direccion: z.string().trim().optional(),
  comuna: z.string().trim().optional(),
  notas: z.string().trim().optional(),
  banco: z.string().trim().optional(),
  tipo_cuenta: z.string().trim().optional(),
  numero_cuenta: z.string().trim().optional(),
  email_confirmacion_pago: z.string().trim().email().optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const permiso = await requirePermission("proveedores", "create");
  if (!permiso.ok) {
    return NextResponse.json(
      { error: permiso.status === 401 ? "No autorizado" : "Sin permiso para crear proveedores" },
      { status: permiso.status }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = proveedorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const datos: Record<string, unknown> = {
    ...parsed.data,
    email: parsed.data.email || undefined,
    sitio_web: parsed.data.sitio_web || undefined,
    email_confirmacion_pago: parsed.data.email_confirmacion_pago || undefined,
  };

  // Los campos bancarios solo se guardan si quien llama tiene el permiso
  // dedicado — nunca confiar en que el cliente los omitió solo porque el
  // formulario no se los mostró.
  const permisoBancario = await requirePermission("proveedores_bancarios", "edit");
  if (!permisoBancario.ok) {
    delete datos.banco;
    delete datos.tipo_cuenta;
    delete datos.numero_cuenta;
    delete datos.email_confirmacion_pago;
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("proveedores")
    .insert(datos)
    .select("id")
    .single();

  if (error) {
    console.error("Error creando proveedor:", error);
    return NextResponse.json({ error: "No se pudo crear el proveedor" }, { status: 500 });
  }

  return NextResponse.json({ success: true, id: data.id });
}
