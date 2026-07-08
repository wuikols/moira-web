import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import BodegaTable from "@/components/admin/BodegaTable";
import type { BodegaItem } from "@/types";

export const metadata: Metadata = { title: "Bodega | Admin" };
export const revalidate = 0;

export default async function BodegaPage() {
  const supabase = await createClient();

  const [{ data: items }, { data: reservas }] = await Promise.all([
    supabase.from("bodega_items").select("*").order("nombre"),
    supabase
      .from("oci_items")
      .select("bodega_item_id, cantidad")
      .not("bodega_item_id", "is", null)
      .or("estado_devolucion.is.null,estado_devolucion.eq.pendiente"),
  ]);

  const reservadoPorItem = new Map<string, number>();
  for (const r of reservas ?? []) {
    if (!r.bodega_item_id) continue;
    reservadoPorItem.set(
      r.bodega_item_id,
      (reservadoPorItem.get(r.bodega_item_id) ?? 0) + Number(r.cantidad)
    );
  }

  const bodegaItems = (items ?? []) as BodegaItem[];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-foreground">Bodega</h1>
        <Link
          href="/admin/bodega/nuevo"
          className="inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Nuevo ítem
        </Link>
      </div>

      <BodegaTable items={bodegaItems} reservadoPorItem={Object.fromEntries(reservadoPorItem)} />
    </div>
  );
}
