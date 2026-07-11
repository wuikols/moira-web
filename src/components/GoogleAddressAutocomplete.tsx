"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";

/**
 * Campo de Dirección con autocompletado de Google Places (New) cuando hay
 * NEXT_PUBLIC_GOOGLE_MAPS_API_KEY configurada — si no existe (el cliente
 * todavía no entregó la key, ver CRM-PROGRESO.md), cae a un <Input> de
 * texto libre normal, idéntico al que ya existía. Ver
 * PLAN-copia-pdf-firma-cliente.md §5 para el diseño completo.
 *
 * El widget se crea de forma imperativa (no como elemento JSX) porque
 * `gmp-place-autocomplete` es un custom element de Google sin tipos de
 * React — se monta dentro de un contenedor con `ref`. El campo sigue
 * siendo editable a mano en todo momento (direcciones rurales sin
 * cobertura, o para corregir lo que sugiere el autocompletado).
 */
interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

let scriptCargando: Promise<void> | null = null;

function cargarGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window !== "undefined" && window.google?.maps?.importLibrary) {
    return Promise.resolve();
  }
  if (scriptCargando) return scriptCargando;

  scriptCargando = new Promise((resolve, reject) => {
    const existente = document.getElementById("google-maps-script");
    if (existente) {
      existente.addEventListener("load", () => resolve());
      existente.addEventListener("error", () => reject(new Error("No se pudo cargar Google Maps")));
      return;
    }
    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("No se pudo cargar Google Maps"));
    document.head.appendChild(script);
  });

  return scriptCargando;
}

export default function GoogleAddressAutocomplete({ id, value, onChange, placeholder }: Props) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
  const [widgetListo, setWidgetListo] = useState(false);

  useEffect(() => {
    if (!apiKey) return;
    let cancelado = false;

    async function iniciar() {
      try {
        await cargarGoogleMapsScript(apiKey!);
        if (cancelado || !containerRef.current) return;

        const placesLib = (await window.google!.maps.importLibrary("places")) as {
          PlaceAutocompleteElement: new () => HTMLElement & {
            addEventListener: (type: "gmp-select", listener: (event: GmpSelectEvent) => void) => void;
          };
        };

        const elemento = new placesLib.PlaceAutocompleteElement();
        if (id) elemento.id = id;
        elemento.setAttribute(
          "class",
          "h-10 w-full min-w-0 rounded-lg border border-border bg-input/50"
        );

        elemento.addEventListener("gmp-select", async (event: GmpSelectEvent) => {
          try {
            const place = event.placePrediction.toPlace();
            await place.fetchFields({ fields: ["formattedAddress"] });
            onChange((place.formattedAddress ?? "").toUpperCase());
          } catch (err) {
            console.error("Error obteniendo el detalle del lugar seleccionado:", err);
          }
        });

        containerRef.current.innerHTML = "";
        containerRef.current.appendChild(elemento);
        if (!cancelado) setWidgetListo(true);
      } catch (err) {
        console.error("Error cargando Google Places Autocomplete:", err);
        // Se queda en el <Input> de respaldo — nunca bloquea el formulario.
      }
    }

    iniciar();
    return () => {
      cancelado = true;
    };
  }, [apiKey, id, onChange]);

  if (!apiKey) {
    return (
      <Input
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
      />
    );
  }

  // El contenedor SIEMPRE se monta cuando hay apiKey (para que `containerRef`
  // exista apenas corre el efecto de arriba) — el <Input> de respaldo se
  // superpone encima mientras el widget no está listo, y desaparece apenas
  // se monta el elemento real de Google. Montar el contenedor solo después
  // de `widgetListo` era un candado circular: el efecto nunca encontraba la
  // ref porque el propio div dependía del estado que el efecto debía setear.
  return (
    <div className="relative">
      <div ref={containerRef} className={widgetListo ? "" : "invisible h-0 overflow-hidden"} />
      {!widgetListo && (
        <Input
          id={id}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
      )}
    </div>
  );
}

interface GmpSelectEvent extends Event {
  placePrediction: {
    toPlace: () => {
      fetchFields: (options: { fields: string[] }) => Promise<void>;
      formattedAddress?: string;
    };
  };
}

declare global {
  interface Window {
    google?: {
      maps: {
        importLibrary: (library: string) => Promise<unknown>;
      };
    };
  }
}
