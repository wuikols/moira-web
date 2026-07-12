import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import ProveedorForm from "@/components/admin/ProveedorForm";
import ProveedorDocumentos from "@/components/admin/ProveedorDocumentos";
import type { Proveedor, ProveedorDocumento } from "@/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Proveedor ${id.slice(0, 8)} | Admin` };
}

export const revalidate = 0;

export default async function ProveedorDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: proveedor, error } = await supabase
    .from("proveedores")
    .select("*, proveedor_documentos(*)")
    .eq("id", id)
    .single();

  if (error || !proveedor) notFound();

  const { proveedor_documentos, ...proveedorData } = proveedor as Proveedor & {
    proveedor_documentos: ProveedorDocumento[];
  };

  return (
    <div className="max-w-5xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/proveedores"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">{proveedorData.nombre}</h1>
      </div>

      <div className="flex flex-col gap-6">
        <ProveedorForm proveedor={proveedorData} />
        <ProveedorDocumentos proveedorId={id} documentos={proveedor_documentos ?? []} />
      </div>
    </div>
  );
}
