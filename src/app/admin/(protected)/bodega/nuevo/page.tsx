import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BodegaItemForm from "@/components/admin/BodegaItemForm";

export const metadata: Metadata = { title: "Nuevo ítem de bodega | Admin" };

export default function NuevoBodegaItemPage() {
  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/bodega"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-foreground">Nuevo ítem de bodega</h1>
      </div>

      <BodegaItemForm />
    </div>
  );
}
