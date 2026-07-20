import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import RealtimeRefresher from "@/components/admin/RealtimeRefresher";
import { TIPOS_NOTIFICABLES, resolverHrefsActividades } from "@/lib/crm/notificaciones";

const TABLAS_TIEMPO_REAL = [
  "clientes",
  "cotizaciones",
  "propuestas",
  "contratos",
  "actividades",
  "mensajes_contacto",
  "proyectos",
  "fichas_tecnicas",
  "oci",
  "ordenes_compra",
  "rfqs",
];

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: perfil } = await supabase
    .from("usuarios_crm")
    .select("activo, nombre_completo, email, avatar_url, rol:roles(nombre, es_admin)")
    .eq("id", user.id)
    .maybeSingle();

  if (!perfil?.activo) {
    redirect("/admin/login");
  }

  const rolInfo = perfil.rol as { nombre?: string; es_admin?: boolean } | null;
  const esAdmin = !!rolInfo?.es_admin;

  const { data: puedeVerLeads } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "read",
  });

  const { data: puedeVerProyectos } = await supabase.rpc("has_permission", {
    p_recurso: "proyectos",
    p_accion: "read",
  });

  const { data: puedeVerProveedores } = await supabase.rpc("has_permission", {
    p_recurso: "proveedores",
    p_accion: "read",
  });

  const { data: puedeVerWhatsapp } = await supabase.rpc("has_permission", {
    p_recurso: "whatsapp",
    p_accion: "read",
  });

  const { data: puedeVerBodega } = await supabase.rpc("has_permission", {
    p_recurso: "bodega",
    p_accion: "read",
  });

  const { data: puedeVerPersonal } = await supabase.rpc("has_permission", {
    p_recurso: "personal",
    p_accion: "read",
  });

  const { data: puedeVerClientes } = await supabase.rpc("has_permission", {
    p_recurso: "clientes",
    p_accion: "read",
  });

  // Contadores para el globo de notificaciones del sidebar
  const [{ count: nuevasSolicitudes }, { count: mensajesNuevos }, { count: whatsappNoLeidos }, { data: actividadesRecientes }] =
    await Promise.all([
      supabase.from("cotizaciones").select("id", { count: "exact", head: true }).eq("estado", "nueva"),
      supabase.from("mensajes_contacto").select("id", { count: "exact", head: true }).eq("estado", "nuevo"),
      supabase.from("whatsapp_conversaciones").select("id", { count: "exact", head: true }).eq("leido", false),
      puedeVerLeads
        ? supabase
            .from("actividades")
            .select("id, tipo, entidad_tipo, entidad_id, datos, created_at")
            .in("tipo", TIPOS_NOTIFICABLES)
            .order("created_at", { ascending: false })
            .limit(20)
        : Promise.resolve({ data: [] }),
    ]);

  const notificacionesIniciales = puedeVerLeads
    ? await resolverHrefsActividades(actividadesRecientes ?? [], supabase)
    : [];

  return (
    <>
      <RealtimeRefresher tables={TABLAS_TIEMPO_REAL} />
      <AdminShell
        permisos={{
          leads: !!puedeVerLeads,
          proyectos: !!puedeVerProyectos,
          proveedores: !!puedeVerProveedores,
          whatsapp: !!puedeVerWhatsapp,
          bodega: !!puedeVerBodega,
          personal: !!puedeVerPersonal,
          clientes: !!puedeVerClientes,
        }}
        badges={{
          cotizaciones: nuevasSolicitudes ?? 0,
          mensajes: mensajesNuevos ?? 0,
          whatsapp: whatsappNoLeidos ?? 0,
        }}
        esAdmin={esAdmin}
        notificacionesIniciales={notificacionesIniciales}
        usuario={{
          nombre: perfil.nombre_completo,
          email: perfil.email,
          avatarUrl: perfil.avatar_url,
          rol: rolInfo?.nombre ?? "",
        }}
        currentUserId={user.id}
      >
        {children}
      </AdminShell>
    </>
  );
}
