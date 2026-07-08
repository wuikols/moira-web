import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { urlPublicaImagen } from "@/lib/config-sitio";
import BodegaItemForm from "@/components/admin/BodegaItemForm";
import BodegaMovimientos from "@/components/admin/BodegaMovimientos";
import BodegaReservas from "@/components/admin/BodegaReservas";
import type { BodegaItem, BodegaMovimiento, BodegaReserva } from "@/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Ítem de bodega ${id.slice(0, 8)} | Admin` };
}

export const revalidate = 0;

export default async function BodegaItemDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: item, error } = await supabase
    .from("bodega_items")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !item) notFound();

  const [{ data: movimientos }, { data: reservas }] = await Promise.all([
    supabase
      .from("bodega_movimientos")
      .select(
        "*, usuario:usuarios_crm!bodega_movimientos_usuario_id_fkey(id, username, nombre_completo), proyecto:proyectos!bodega_movimientos_proyecto_id_fkey(id, nombre)"
      )
      .eq("bodega_item_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("oci_items")
      .select(
        "id, descripcion, cantidad, fecha_retiro, fecha_devolucion, estado_devolucion, oci:oci_id(proyecto:proyectos(id, nombre, fecha_evento))"
      )
      .eq("bodega_item_id", id)
      .or("estado_devolucion.is.null,estado_devolucion.eq.pendiente"),
  ]);

  const bodegaItem = item as BodegaItem;
  const fotoUrl = bodegaItem.foto_path ? urlPublicaImagen(bodegaItem.foto_path) : null;
  const reservado = (reservas ?? []).reduce((acc, r) => acc + Number(r.cantidad), 0);
  const disponible = bodegaItem.stock_total - reservado;

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/bodega"
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-foreground">{bodegaItem.nombre}</h1>
          <p className="text-sm text-muted-foreground">
            Disponible: <span className="font-medium text-foreground">{disponible}</span> de{" "}
            {bodegaItem.stock_total} · Reservado: {reservado}
            {disponible < bodegaItem.stock_minimo && (
              <span className="ml-2 text-destructive font-medium">· Stock bajo el mínimo</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <BodegaItemForm item={bodegaItem} fotoUrl={fotoUrl} />
        <BodegaReservas reservas={(reservas ?? []) as unknown as BodegaReserva[]} />
        <BodegaMovimientos
          itemId={id}
          stockActual={bodegaItem.stock_total}
          movimientos={(movimientos ?? []) as unknown as BodegaMovimiento[]}
        />
      </div>
    </div>
  );
}
