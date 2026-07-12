"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import EliminarForzadoDialog from "./EliminarForzadoDialog";

export default function ContratoEliminarBoton({
  contratoId,
  numeroVersion,
}: {
  contratoId: string;
  numeroVersion: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-destructive hover:text-destructive gap-1.5 h-auto py-1"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Eliminar
      </Button>
      <EliminarForzadoDialog
        open={open}
        onOpenChange={setOpen}
        tipo="contrato"
        nombreEntidad={`el Contrato versión ${numeroVersion}`}
        impactoUrl={`/api/admin/contratos/${contratoId}/impacto-borrado`}
        deleteUrl={`/api/admin/contratos/${contratoId}`}
        buildBody={(motivo) => ({ motivo })}
      />
    </>
  );
}
