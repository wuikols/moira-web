import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface ResultadoBusqueda {
  tipo: "cotizacion" | "cliente" | "proyecto" | "proveedor" | "whatsapp" | "bodega" | "personal";
  id: string;
  titulo: string;
  subtitulo?: string;
  href: string;
}

/**
 * Búsqueda global del panel (Cmd+K). Usa el cliente con sesión del usuario —
 * RLS filtra sola lo que su rol no puede ver, así que no hay que replicar
 * la matriz de permisos acá.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json({ resultados: [] });
  }

  const patron = `%${q}%`;
  const resultados: ResultadoBusqueda[] = [];

  const [cotizaciones, clientes, proyectos, proveedores, conversaciones, bodegaItems, personal] = await Promise.all([
    supabase
      .from("cotizaciones")
      .select("id, nombre_cliente, tipo_evento, email")
      .or(`nombre_cliente.ilike.${patron},email.ilike.${patron},nombre_pareja.ilike.${patron}`)
      .limit(5),
    supabase
      .from("clientes")
      .select("id, nombre, email, telefono")
      .or(`nombre.ilike.${patron},email.ilike.${patron},telefono.ilike.${patron}`)
      .limit(5),
    supabase
      .from("proyectos")
      .select("id, nombre, fecha_evento")
      .ilike("nombre", patron)
      .limit(5),
    supabase
      .from("proveedores")
      .select("id, nombre, rubro")
      .or(`nombre.ilike.${patron},rubro.ilike.${patron}`)
      .limit(5),
    supabase
      .from("whatsapp_conversaciones")
      .select("id, nombre_contacto, telefono_cliente")
      .or(`nombre_contacto.ilike.${patron},telefono_cliente.ilike.${patron}`)
      .limit(5),
    supabase
      .from("bodega_items")
      .select("id, nombre, categoria, sku")
      .or(`nombre.ilike.${patron},categoria.ilike.${patron},sku.ilike.${patron}`)
      .limit(5),
    supabase
      .from("personal_freelance")
      .select("id, nombre, especialidad")
      .or(`nombre.ilike.${patron},especialidad.ilike.${patron}`)
      .limit(5),
  ]);

  for (const c of cotizaciones.data ?? []) {
    resultados.push({
      tipo: "cotizacion",
      id: c.id,
      titulo: c.nombre_cliente,
      subtitulo: `Cotización · ${c.tipo_evento}`,
      href: `/admin/cotizaciones/${c.id}`,
    });
  }
  for (const c of clientes.data ?? []) {
    // Los clientes no tienen página propia todavía — se llega por sus cotizaciones
    resultados.push({
      tipo: "cliente",
      id: c.id,
      titulo: c.nombre,
      subtitulo: `Cliente · ${c.email ?? c.telefono ?? ""}`,
      href: `/admin/cotizaciones`,
    });
  }
  for (const p of proyectos.data ?? []) {
    resultados.push({
      tipo: "proyecto",
      id: p.id,
      titulo: p.nombre,
      subtitulo: `Proyecto · ${p.fecha_evento}`,
      href: `/admin/proyectos/${p.id}`,
    });
  }
  for (const p of proveedores.data ?? []) {
    resultados.push({
      tipo: "proveedor",
      id: p.id,
      titulo: p.nombre,
      subtitulo: `Proveedor · ${p.rubro ?? ""}`,
      href: `/admin/proveedores/${p.id}`,
    });
  }
  for (const w of conversaciones.data ?? []) {
    resultados.push({
      tipo: "whatsapp",
      id: w.id,
      titulo: w.nombre_contacto ?? w.telefono_cliente,
      subtitulo: `WhatsApp · ${w.telefono_cliente}`,
      href: `/admin/mensajeria/whatsapp/${w.id}`,
    });
  }
  for (const b of bodegaItems.data ?? []) {
    resultados.push({
      tipo: "bodega",
      id: b.id,
      titulo: b.nombre,
      subtitulo: `Bodega · ${b.categoria ?? b.sku ?? ""}`,
      href: `/admin/bodega/${b.id}`,
    });
  }
  for (const p of personal.data ?? []) {
    resultados.push({
      tipo: "personal",
      id: p.id,
      titulo: p.nombre,
      subtitulo: `Personal freelance · ${p.especialidad}`,
      href: `/admin/personal/${p.id}`,
    });
  }

  return NextResponse.json({ resultados });
}
