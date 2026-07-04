export interface Region {
  nombre: string;
  disponible: boolean;
}

export interface Provincia {
  nombre: string;
  comunas: string[];
}

// Las 16 regiones de Chile. Solo la Región Metropolitana está disponible
// mientras la operación se limita a esa zona.
export const REGIONES: Region[] = [
  { nombre: "Región Metropolitana", disponible: true },
  { nombre: "Arica y Parinacota", disponible: false },
  { nombre: "Tarapacá", disponible: false },
  { nombre: "Antofagasta", disponible: false },
  { nombre: "Atacama", disponible: false },
  { nombre: "Coquimbo", disponible: false },
  { nombre: "Valparaíso", disponible: false },
  { nombre: "O'Higgins", disponible: false },
  { nombre: "Maule", disponible: false },
  { nombre: "Ñuble", disponible: false },
  { nombre: "Biobío", disponible: false },
  { nombre: "La Araucanía", disponible: false },
  { nombre: "Los Ríos", disponible: false },
  { nombre: "Los Lagos", disponible: false },
  { nombre: "Aysén", disponible: false },
  { nombre: "Magallanes", disponible: false },
];

// Provincias y comunas de la Región Metropolitana de Santiago.
export const PROVINCIAS_RM: Provincia[] = [
  {
    nombre: "Santiago",
    comunas: [
      "Cerrillos",
      "Cerro Navia",
      "Conchalí",
      "El Bosque",
      "Estación Central",
      "Huechuraba",
      "Independencia",
      "La Cisterna",
      "La Florida",
      "La Granja",
      "La Pintana",
      "La Reina",
      "Las Condes",
      "Lo Barnechea",
      "Lo Espejo",
      "Lo Prado",
      "Macul",
      "Maipú",
      "Ñuñoa",
      "Pedro Aguirre Cerda",
      "Peñalolén",
      "Providencia",
      "Pudahuel",
      "Quilicura",
      "Quinta Normal",
      "Recoleta",
      "Renca",
      "San Joaquín",
      "San Miguel",
      "San Ramón",
      "Santiago",
      "Vitacura",
    ],
  },
  {
    nombre: "Cordillera",
    comunas: ["Puente Alto", "Pirque", "San José de Maipo"],
  },
  {
    nombre: "Chacabuco",
    comunas: ["Colina", "Lampa", "Til Til"],
  },
  {
    nombre: "Maipo",
    comunas: ["San Bernardo", "Buin", "Calera de Tango", "Paine"],
  },
  {
    nombre: "Melipilla",
    comunas: ["Melipilla", "Alhué", "Curacaví", "María Pinto", "San Pedro"],
  },
  {
    nombre: "Talagante",
    comunas: ["Talagante", "El Monte", "Isla de Maipo", "Padre Hurtado", "Peñaflor"],
  },
];

export function getProvincias(region: string): Provincia[] {
  return region === "Región Metropolitana" ? PROVINCIAS_RM : [];
}

export function getComunas(region: string, provincia: string): string[] {
  return getProvincias(region).find((p) => p.nombre === provincia)?.comunas ?? [];
}
