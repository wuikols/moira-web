import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import CotizacionesBoard from "@/components/admin/CotizacionesBoard";
import CrearCotizacionManualDialog from "@/components/admin/CrearCotizacionManualDialog";
import type { Cotizacion, UsuarioCrmBasico } from "@/types";

export const metadata: Metadata = { title: "Solicitudes | Admin" };
export const revalidate = 0;

export default async function CotizacionesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cotizaciones")
    .select("*")
    .order("created_at", { ascending: false });
  const cotizaciones: Cotizacion[] = (data ?? []) as Cotizacion[];

  const { data: puedeCrear } = await supabase.rpc("has_permission", {
    p_recurso: "leads",
    p_accion: "create",
  });

  const { data: usuarios } = await supabase
    .from("usuarios_crm")
    .select("id, username, nombre_completo")
    .eq("activo", true)
    .order("nombre_completo");

  const mesesRecientes = mesesRodantes(3);
  const porMes = new Map(mesesRecientes.map((m) => [m.clave, 0]));
  for (const c of cotizaciones) {
    const clave = c.created_at.slice(0, 7);
    if (porMes.has(clave)) porMes.set(clave, (porMes.get(clave) ?? 0) + 1);
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Solicitudes</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{cotizaciones.length} en total</span>
          {puedeCrear && (
            <CrearCotizacionManualDialog usuarios={(usuarios ?? []) as UsuarioCrmBasico[]} />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {mesesRecientes.map((m) => (
          <div key={m.clave} className="p-5 bg-card rounded-xl border border-border">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{m.label}</p>
            <p className="text-2xl font-bold text-foreground leading-none">{porMes.get(m.clave) ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-1">solicitudes recibidas</p>
          </div>
        ))}
      </div>

      <CotizacionesBoard cotizacionesIniciales={cotizaciones} />
    </div>
  );
}

function mesesRodantes(cantidad: number): { clave: string; label: string }[] {
  const hoy = new Date();
  const meses: { clave: string; label: string }[] = [];
  for (let i = cantidad - 1; i >= 0; i--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    const clave = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;
    const label = fecha.toLocaleDateString("es-CL", { month: "long", year: "numeric" });
    meses.push({ clave, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return meses;
}
