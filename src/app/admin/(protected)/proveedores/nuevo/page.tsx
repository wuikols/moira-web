import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { tienePermiso } from "@/lib/crm/auth";
import ProveedorForm from "@/components/admin/ProveedorForm";

export const metadata: Metadata = { title: "Nuevo proveedor | Admin" };

export default async function NuevoProveedorPage() {
  const mostrarBancario = await tienePermiso("proveedores_bancarios", "edit");

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/proveedores"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">Nuevo proveedor</h1>
      </div>

      <ProveedorForm mostrarBancario={mostrarBancario} />
    </div>
  );
}
