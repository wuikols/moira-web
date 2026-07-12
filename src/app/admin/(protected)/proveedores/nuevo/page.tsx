import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ProveedorForm from "@/components/admin/ProveedorForm";

export const metadata: Metadata = { title: "Nuevo proveedor | Admin" };

export default function NuevoProveedorPage() {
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

      <ProveedorForm />
    </div>
  );
}
