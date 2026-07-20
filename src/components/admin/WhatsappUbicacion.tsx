"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import GoogleAddressAutocomplete from "@/components/GoogleAddressAutocomplete";

export default function WhatsappUbicacion({
  onEnviar,
  enviando,
}: {
  onEnviar: (place: { direccion: string; lat: number; lng: number }) => void;
  enviando: boolean;
}) {
  const [direccion, setDireccion] = useState("");
  const [lugar, setLugar] = useState<{ direccion: string; lat: number; lng: number } | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-border bg-input/50 hover:bg-input/70 transition-colors outline-none">
        <MapPin className="h-4 w-4" />
      </PopoverTrigger>
      <PopoverContent className="w-72 flex flex-col gap-2">
        <GoogleAddressAutocomplete
          value={direccion}
          onChange={setDireccion}
          placeholder="Buscar dirección..."
          onPlaceSelected={setLugar}
        />
        <Button
          type="button"
          size="sm"
          disabled={!lugar || enviando}
          onClick={() => {
            if (!lugar) return;
            onEnviar(lugar);
            setOpen(false);
            setDireccion("");
            setLugar(null);
          }}
        >
          Enviar ubicación
        </Button>
      </PopoverContent>
    </Popover>
  );
}
