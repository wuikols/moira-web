import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ProyectoActions from "@/components/admin/ProyectoActions";
import RfqForm from "@/components/admin/RfqForm";
import RfqsHistorial from "@/components/admin/RfqsHistorial";
import OrdenCompraForm from "@/components/admin/OrdenCompraForm";
import OrdenesCompraHistorial from "@/components/admin/OrdenesCompraHistorial";
import FichaTecnica from "@/components/admin/FichaTecnica";
import EquipoEvento from "@/components/admin/EquipoEvento";
import type {
  Proyecto,
  OciItem,
  UsuarioCrmBasico,
  Proveedor,
  Rfq,
  OrdenCompra,
  BodegaItem,
  PersonalFreelance,
  ProyectoPersonal,
} from "@/types";

export const revalidate = 0;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Proyecto ${id.slice(0, 8)} | Admin` };
}

export default async function ProyectoDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: proyecto, error } = await supabase
    .from("proyectos")
    .select("*")
    .eq("id", id)
    .single<Proyecto>();

  if (error || !proyecto) notFound();

  const { data: oci } = await supabase
    .from("oci")
    .select("id, oci_items(*, bodega_item:bodega_items(id, nombre, tipo))")
    .eq("proyecto_id", id)
    .maybeSingle();

  const ociItems = ((oci?.oci_items ?? []) as OciItem[]).sort((a, b) => a.orden - b.orden);

  const { data: bodegaItems } = await supabase
    .from("bodega_items")
    .select("*")
    .eq("activo", true)
    .order("nombre");

  const { data: usuarios } = await supabase
    .from("usuarios_crm")
    .select("id, username, nombre_completo")
    .eq("activo", true)
    .order("nombre_completo");

  const { data: proveedores } = await supabase
    .from("proveedores")
    .select("*, proveedor_documentos(*)")
    .eq("activo", true)
    .order("nombre");

  const { data: rfqs } = await supabase
    .from("rfqs")
    .select("*, rfq_items(*), proveedor:proveedores(nombre)")
    .eq("proyecto_id", id)
    .order("created_at", { ascending: false });

  const { data: ordenesCompra } = await supabase
    .from("ordenes_compra")
    .select("*, oc_items(*), proveedor:proveedores(nombre)")
    .eq("proyecto_id", id)
    .order("created_at", { ascending: false });

  const rfqsRespondidas = ((rfqs ?? []) as Rfq[]).filter(
    (r) => r.estado === "respondida" && !(ordenesCompra ?? []).some((oc) => oc.rfq_id === r.id)
  );

  const { data: personalDisponible } = await supabase
    .from("personal_freelance")
    .select("*")
    .eq("activo", true)
    .order("nombre");

  const { data: asignacionesPersonal } = await supabase
    .from("proyecto_personal")
    .select("*, freelancer:personal_freelance(id, nombre, especialidad)")
    .eq("proyecto_id", id)
    .order("created_at", { ascending: true });

  return (
    <div className="max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/proyectos"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-foreground">{proyecto.nombre}</h1>
          <p className="text-sm text-muted-foreground">
            {proyecto.tipo_evento} — {proyecto.fecha_evento} · {proyecto.lugar_evento}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 flex flex-col gap-6">
          <FichaTecnica ociItems={ociItems} bodegaItems={(bodegaItems ?? []) as BodegaItem[]} />

          <EquipoEvento
            proyectoId={id}
            asignaciones={(asignacionesPersonal ?? []) as unknown as ProyectoPersonal[]}
            personalDisponible={(personalDisponible ?? []) as PersonalFreelance[]}
          />

          <RfqsHistorial rfqs={(rfqs ?? []) as Rfq[]} />
          <RfqForm
            contexto={{ tipo: "proyecto", id }}
            items={ociItems}
            proveedores={(proveedores ?? []) as Proveedor[]}
          />

          <OrdenesCompraHistorial ordenes={(ordenesCompra ?? []) as OrdenCompra[]} />
          <OrdenCompraForm
            proyectoId={id}
            proveedores={(proveedores ?? []) as Proveedor[]}
            rfqsRespondidas={rfqsRespondidas}
          />
        </div>

        <div className="flex flex-col gap-4">
          <ProyectoActions
            proyecto={proyecto}
            usuarios={(usuarios ?? []) as UsuarioCrmBasico[]}
          />
        </div>
      </div>
    </div>
  );
}
