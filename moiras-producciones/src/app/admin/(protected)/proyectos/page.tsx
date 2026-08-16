import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import ProyectosTable from "@/components/admin/ProyectosTable";
import type { Proyecto } from "@/types";

export const metadata: Metadata = { title: "Proyectos | Admin" };
export const revalidate = 0;

export default async function ProyectosPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("proyectos")
    .select("*, productor:usuarios_crm!proyectos_productor_id_fkey(nombre_completo)")
    .order("created_at", { ascending: false });

  const proyectos = (data ?? []) as (Proyecto & {
    productor?: { nombre_completo: string } | null;
  })[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Proyectos</h1>
        <span className="text-sm text-muted-foreground">{proyectos.length} en total</span>
      </div>

      <ProyectosTable proyectos={proyectos} />
    </div>
  );
}
