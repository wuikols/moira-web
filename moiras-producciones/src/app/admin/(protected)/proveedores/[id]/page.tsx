import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { tienePermiso } from "@/lib/crm/auth";
import ProveedorForm from "@/components/admin/ProveedorForm";
import ProveedorDocumentos from "@/components/admin/ProveedorDocumentos";
import ProveedorFichaLocalForm from "@/components/admin/ProveedorFichaLocalForm";
import type { Proveedor, ProveedorDocumento, ProveedorFichaLocal } from "@/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Proveedor ${id.slice(0, 8)} | Admin` };
}

export const revalidate = 0;

export default async function ProveedorDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: proveedor, error }, mostrarBancario] = await Promise.all([
    supabase
      .from("proveedores")
      .select("*, proveedor_documentos(*), ficha_local:proveedor_ficha_local(*)")
      .eq("id", id)
      .single(),
    tienePermiso("proveedores_bancarios", "edit"),
  ]);

  if (error || !proveedor) notFound();

  const { proveedor_documentos, ficha_local, ...proveedorData } = proveedor as Proveedor & {
    proveedor_documentos: ProveedorDocumento[];
    ficha_local: ProveedorFichaLocal | ProveedorFichaLocal[] | null;
  };

  // Los datos bancarios viajaron en el select("*") — si no tiene el permiso
  // dedicado, se quitan acá antes de que el Server Component los serialice
  // hacia el cliente. No basta con ocultarlos en el formulario.
  if (!mostrarBancario) {
    delete proveedorData.banco;
    delete proveedorData.tipo_cuenta;
    delete proveedorData.numero_cuenta;
    delete proveedorData.email_confirmacion_pago;
  }

  const fichaLocal = Array.isArray(ficha_local) ? ficha_local[0] : ficha_local;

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
        <ProveedorForm proveedor={proveedorData} mostrarBancario={mostrarBancario} />
        {proveedorData.tipo === "locales" && (
          <ProveedorFichaLocalForm proveedorId={id} ficha={fichaLocal ?? undefined} />
        )}
        <ProveedorDocumentos proveedorId={id} documentos={proveedor_documentos ?? []} />
      </div>
    </div>
  );
}
