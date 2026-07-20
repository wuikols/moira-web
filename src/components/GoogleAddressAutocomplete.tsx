"use client";

import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";

/**
 * Campo de Dirección con autocompletado de Google Places cuando hay
 * NEXT_PUBLIC_GOOGLE_MAPS_API_KEY configurada — si no existe (el cliente
 * todavía no entregó la key, ver CRM-PROGRESO.md), es un <Input> de texto
 * libre normal, idéntico al que ya existía. Ver
 * PLAN-copia-pdf-firma-cliente.md §5 para el diseño completo.
 *
 * Usa `google.maps.places.Autocomplete` (API clásica, atada directo al
 * `<input>` vía ref) en vez de `PlaceAutocompleteElement`/`importLibrary`:
 * el script clásico (`&libraries=places`) no expone `importLibrary` —
 * confirmado en producción (`TypeError: window.google.maps.importLibrary
 * is not a function`) — así que se usa la API que el propio script sí
 * carga. El campo sigue siendo el mismo `<Input>` de siempre, siempre
 * editable a mano (direcciones rurales sin cobertura, o para corregir lo
 * que sugiere el autocompletado).
 */
interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Si se pasa, además de actualizar el texto entrega lat/lng del lugar
   *  elegido — usado para mandar ubicaciones por WhatsApp. */
  onPlaceSelected?: (place: { direccion: string; lat: number; lng: number }) => void;
}

let scriptCargando: Promise<void> | null = null;

// Con `loading=async`, el evento `load` del script dispara antes de que
// `google.maps.places` quede poblado (confirmado en producción: el evento
// `load` corre pero `places` sigue `undefined` en ese mismo tick) — hay que
// esperar activamente a que aparezca, no basta con el evento del script.
function esperarPlaces(): Promise<void> {
  if (window.google?.maps?.places) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const inicio = Date.now();
    const intervalo = setInterval(() => {
      if (window.google?.maps?.places) {
        clearInterval(intervalo);
        resolve();
      } else if (Date.now() - inicio > 8000) {
        clearInterval(intervalo);
        reject(new Error("Google Maps Places no quedó disponible a tiempo"));
      }
    }, 100);
  });
}

function cargarGoogleMapsScript(apiKey: string): Promise<void> {
  if (typeof window !== "undefined" && window.google?.maps?.places) {
    return Promise.resolve();
  }
  if (scriptCargando) return scriptCargando;

  scriptCargando = new Promise((resolve, reject) => {
    const existente = document.getElementById("google-maps-script");
    if (existente) {
      existente.addEventListener("load", () => esperarPlaces().then(resolve, reject));
      existente.addEventListener("error", () => reject(new Error("No se pudo cargar Google Maps")));
      return;
    }
    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&loading=async`;
    script.async = true;
    script.onload = () => esperarPlaces().then(resolve, reject);
    script.onerror = () => reject(new Error("No se pudo cargar Google Maps"));
    document.head.appendChild(script);
  });

  return scriptCargando;
}

export default function GoogleAddressAutocomplete({ id, value, onChange, placeholder, onPlaceSelected }: Props) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useRef(onChange);
  const onPlaceSelectedRef = useRef(onPlaceSelected);

  // Mantiene la referencia al último onChange sin agregarlo como dependencia
  // del efecto de abajo (que solo debe correr una vez por apiKey/id, no cada
  // vez que el padre pasa un onChange nuevo) — nunca se lee/escribe en el
  // cuerpo del render, solo dentro de este efecto, así que no viola la regla
  // de refs puros.
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    onPlaceSelectedRef.current = onPlaceSelected;
  });

  useEffect(() => {
    if (!apiKey) return;
    let cancelado = false;

    cargarGoogleMapsScript(apiKey)
      .then(() => {
        if (cancelado || !inputRef.current || !window.google?.maps?.places) return;

        const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
          fields: ["formatted_address", "geometry"],
          componentRestrictions: { country: "cl" },
        });

        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place?.formatted_address) {
            onChangeRef.current(place.formatted_address.toUpperCase());
          }
          const lat = place?.geometry?.location?.lat();
          const lng = place?.geometry?.location?.lng();
          if (place?.formatted_address && lat !== undefined && lng !== undefined) {
            onPlaceSelectedRef.current?.({ direccion: place.formatted_address, lat, lng });
          }
        });
      })
      .catch((err) => {
        console.error("Error cargando Google Places Autocomplete:", err);
        // Se queda como <Input> de texto libre normal — nunca bloquea el formulario.
      });

    return () => {
      cancelado = true;
    };
  }, [apiKey, id]);

  return (
    <Input
      ref={inputRef}
      id={id}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value.toUpperCase())}
      autoComplete="off"
    />
  );
}

declare global {
  interface Window {
    google?: {
      maps: {
        places: {
          Autocomplete: new (
            input: HTMLInputElement,
            options?: { fields?: string[]; componentRestrictions?: { country: string } }
          ) => {
            addListener: (event: "place_changed", handler: () => void) => void;
            getPlace: () => {
              formatted_address?: string;
              geometry?: { location?: { lat: () => number; lng: () => number } };
            };
          };
        };
      };
    };
  }
}
