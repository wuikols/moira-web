"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import PerfilForm from "./PerfilForm";
import PerfilFoto from "./PerfilFoto";
import PerfilCambiarPassword from "./PerfilCambiarPassword";

interface PerfilData {
  nombre_completo: string;
  email: string;
  celular: string | null;
  avatar_url: string | null;
  rol: { nombre: string } | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function PerfilModal({ open, onOpenChange }: Props) {
  const [perfil, setPerfil] = useState<PerfilData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      cargarPerfil();
    }
  }, [open]);

  async function cargarPerfil() {
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      const { data } = await supabase
        .from("usuarios_crm")
        .select("nombre_completo, email, celular, avatar_url, rol:roles(nombre)")
        .eq("id", user.id)
        .single();
      
      if (data) {
        setPerfil(data as unknown as PerfilData);
      }
    }
    setLoading(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Mi Perfil</DialogTitle>
        </DialogHeader>

        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando...</p>
        ) : perfil ? (
          <div className="flex flex-col gap-6 mt-4">
            <PerfilFoto avatarUrlActual={perfil.avatar_url} nombre={perfil.nombre_completo} />
            <PerfilForm
              nombreCompleto={perfil.nombre_completo}
              email={perfil.email}
              celular={perfil.celular ?? ""}
              rol={perfil.rol?.nombre ?? ""}
            />
            <PerfilCambiarPassword />
          </div>
        ) : (
          <p className="text-sm text-destructive">Error al cargar el perfil.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
