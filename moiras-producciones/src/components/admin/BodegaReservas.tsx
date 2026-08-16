import Link from "next/link";
import type { BodegaReserva } from "@/types";

export default function BodegaReservas({ reservas }: { reservas: BodegaReserva[] }) {
  if (reservas.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-5">
      <h2 className="font-semibold text-foreground mb-3">Reservado en proyectos activos</h2>
      <div className="flex flex-col divide-y divide-border">
        {reservas.map((r) => {
          const proyecto = r.oci?.proyecto;
          return (
            <div key={r.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                {proyecto ? (
                  <Link
                    href={`/admin/proyectos/${proyecto.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {proyecto.nombre}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">Proyecto sin nombre</span>
                )}
                <p className="text-xs text-muted-foreground">
                  {r.fecha_retiro
                    ? `Retiro: ${new Date(r.fecha_retiro).toLocaleDateString("es-CL")}`
                    : "Sin fecha de retiro"}
                  {r.fecha_devolucion &&
                    ` · Devolución: ${new Date(r.fecha_devolucion).toLocaleDateString("es-CL")}`}
                </p>
              </div>
              <span className="font-medium text-foreground">{r.cantidad} un.</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
