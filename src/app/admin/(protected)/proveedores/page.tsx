import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { tienePermiso } from "@/lib/crm/auth";
import ProveedoresTable from "@/components/admin/ProveedoresTable";
import type { Proveedor } from "@/types";

export const metadata: Metadata = { title: "Proveedores | Admin" };
export const revalidate = 0;

export default async function ProveedoresPage() {
  const supabase = await createClient();
  const [{ data }, mostrarBancario] = await Promise.all([
    supabase.from("proveedores").select("*, proveedor_documentos(*)").order("nombre"),
    tienePermiso("proveedores_bancarios", "edit"),
  ]);

  // select("*") trae las columnas bancarias — si no tiene el permiso dedicado,
  // se quitan acá antes de que lleguen al Client Component (y de ahí al
  // payload que recibe el navegador), no basta con no renderizarlas.
  const proveedores = ((data ?? []) as Proveedor[]).map((p) => {
    if (mostrarBancario) return p;
    const { banco: _banco, tipo_cuenta: _tipoCuenta, numero_cuenta: _numeroCuenta, email_confirmacion_pago: _emailPago, ...resto } = p;
    return resto;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Proveedores</h1>
        <Link
          href="/admin/proveedores/nuevo"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Nuevo proveedor
        </Link>
      </div>

      <ProveedoresTable proveedores={proveedores} />
    </div>
  );
}
