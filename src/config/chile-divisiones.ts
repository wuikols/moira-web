import type { RegionChile } from "@/types";

/**
 * Division politico-administrativa de Chile: 16 regiones, 56 provincias,
 * 346 comunas. Fuente: division oficial vigente (incluye Region de Nuble).
 */
export const CHILE_DIVISIONES: RegionChile[] = [
  {
    region: "Arica y Parinacota",
    numero: "XV",
    provincias: [
      {
        nombre: "Arica",
        comunas: ["Arica", "Camarones"],
      },
      {
        nombre: "Parinacota",
        comunas: ["Putre", "General Lagos"],
      },
    ],
  },
  {
    region: "Tarapacá",
    numero: "I",
    provincias: [
      {
        nombre: "Iquique",
        comunas: ["Iquique", "Alto Hospicio"],
      },
      {
        nombre: "Tamarugal",
        comunas: ["Pozo Almonte", "Camiña", "Colchane", "Huara", "Pica"],
      },
    ],
  },
  {
    region: "Antofagasta",
    numero: "II",
    provincias: [
      {
        nombre: "Antofagasta",
        comunas: ["Antofagasta", "Mejillones", "Sierra Gorda", "Taltal"],
      },
      {
        nombre: "El Loa",
        comunas: ["Calama", "Ollagüe", "San Pedro de Atacama"],
      },
      {
        nombre: "Tocopilla",
        comunas: ["Tocopilla", "María Elena"],
      },
    ],
  },
  {
    region: "Atacama",
    numero: "III",
    provincias: [
      {
        nombre: "Copiapó",
        comunas: ["Copiapó", "Caldera", "Tierra Amarilla"],
      },
      {
        nombre: "Chañaral",
        comunas: ["Chañaral", "Diego de Almagro"],
      },
      {
        nombre: "Huasco",
        comunas: ["Vallenar", "Alto del Carmen", "Freirina", "Huasco"],
      },
    ],
  },
  {
    region: "Coquimbo",
    numero: "IV",
    provincias: [
      {
        nombre: "Elqui",
        comunas: ["La Serena", "Coquimbo", "Andacollo", "La Higuera", "Paiguano", "Vicuña"],
      },
      {
        nombre: "Choapa",
        comunas: ["Illapel", "Canela", "Los Vilos", "Salamanca"],
      },
      {
        nombre: "Limarí",
        comunas: ["Ovalle", "Combarbalá", "Monte Patria", "Punitaqui", "Río Hurtado"],
      },
    ],
  },
  {
    region: "Valparaíso",
    numero: "V",
    provincias: [
      {
        nombre: "Valparaíso",
        comunas: ["Valparaíso", "Casablanca", "Concón", "Juan Fernández", "Puchuncaví", "Quintero", "Viña del Mar"],
      },
      {
        nombre: "Isla de Pascua",
        comunas: ["Isla de Pascua"],
      },
      {
        nombre: "Los Andes",
        comunas: ["Los Andes", "Calle Larga", "Rinconada", "San Esteban"],
      },
      {
        nombre: "Petorca",
        comunas: ["La Ligua", "Cabildo", "Papudo", "Petorca", "Zapallar"],
      },
      {
        nombre: "Quillota",
        comunas: ["Quillota", "La Calera", "Hijuelas", "La Cruz", "Nogales"],
      },
      {
        nombre: "San Antonio",
        comunas: ["San Antonio", "Algarrobo", "Cartagena", "El Quisco", "El Tabo", "Santo Domingo"],
      },
      {
        nombre: "San Felipe de Aconcagua",
        comunas: ["San Felipe", "Catemu", "Llaillay", "Panquehue", "Putaendo", "Santa María"],
      },
      {
        nombre: "Marga Marga",
        comunas: ["Quilpué", "Limache", "Olmué", "Villa Alemana"],
      },
    ],
  },
  {
    region: "Libertador Gral. Bernardo O'Higgins",
    numero: "VI",
    provincias: [
      {
        nombre: "Cachapoal",
        comunas: ["Rancagua", "Codegua", "Coinco", "Coltauco", "Doñihue", "Graneros", "Las Cabras", "Machalí", "Malloa", "Mostazal", "Olivar", "Peumo", "Pichidegua", "Quinta de Tilcoco", "Rengo", "Requínoa", "San Vicente"],
      },
      {
        nombre: "Cardenal Caro",
        comunas: ["Pichilemu", "La Estrella", "Litueche", "Marichihue", "Navidad", "Paredones"],
      },
      {
        nombre: "Colchagua",
        comunas: ["San Fernando", "Chépica", "Chimbarongo", "Lolol", "Nancagua", "Palmilla", "Peralillo", "Placilla", "Pumanque", "Santa Cruz"],
      },
    ],
  },
  {
    region: "Maule",
    numero: "VII",
    provincias: [
      {
        nombre: "Talca",
        comunas: ["Talca", "Constitución", "Curepto", "Empedrado", "Maule", "Pelarco", "Pencahue", "Río Claro", "San Clemente", "San Rafael"],
      },
      {
        nombre: "Cauquenes",
        comunas: ["Cauquenes", "Chanco", "Pelluhue"],
      },
      {
        nombre: "Curicó",
        comunas: ["Curicó", "Hualañé", "Licantén", "Molina", "Rauco", "Romeral", "Sagrada Familia", "Teno", "Vichuquén"],
      },
      {
        nombre: "Linares",
        comunas: ["Linares", "Colbún", "Longaví", "Parral", "Retiro", "San Javier", "Villa Alegre", "Yerbas Buenas"],
      },
    ],
  },
  {
    region: "Ñuble",
    numero: "XVI",
    provincias: [
      {
        nombre: "Diguillín",
        comunas: ["Chillán", "Chillán Viejo", "Quillón", "Bulnes", "San Ignacio", "El Carmen", "Pinto", "Pemuco", "Yungay"],
      },
      {
        nombre: "Itata",
        comunas: ["Quirihue", "Cobquecura", "Ninhue", "Treguaco", "Coelemu", "Portezuelo", "Ránquil"],
      },
      {
        nombre: "Punilla",
        comunas: ["San Carlos", "Ñiquén", "Coihueco", "San Fabián", "San Nicolás"],
      },
    ],
  },
  {
    region: "Biobío",
    numero: "VIII",
    provincias: [
      {
        nombre: "Concepción",
        comunas: ["Concepción", "Coronel", "Chiguayante", "Florida", "Hualqui", "Lota", "Penco", "San Pedro de la Paz", "Santa Juana", "Talcahuano", "Tomé", "Hualpén"],
      },
      {
        nombre: "Arauco",
        comunas: ["Lebu", "Arauco", "Cañete", "Contulmo", "Curanilahue", "Los Álamos", "Tirúa"],
      },
      {
        nombre: "Biobío",
        comunas: ["Los Ángeles", "Antuco", "Cabrero", "Laja", "Mulchén", "Nacimiento", "Negrete", "Quilaco", "Quilleco", "San Rosendo", "Santa Bárbara", "Tucapel", "Yumbel", "Alto Biobío"],
      },
    ],
  },
  {
    region: "La Araucanía",
    numero: "IX",
    provincias: [
      {
        nombre: "Cautín",
        comunas: ["Temuco", "Carahue", "Cunco", "Curarrehue", "Freire", "Galvarino", "Gorbea", "Lautaro", "Loncoche", "Melipeuco", "Nueva Imperial", "Padre Las Casas", "Perquenco", "Pitrufquén", "Pucón", "Saavedra", "Teodoro Schmidt", "Toltén", "Vilcún", "Villarrica", "Cholchol"],
      },
      {
        nombre: "Malleco",
        comunas: ["Angol", "Collipulli", "Curacautín", "Ercilla", "Lonquimay", "Los Sauces", "Lumaco", "Purén", "Renaico", "Traiguén", "Victoria"],
      },
    ],
  },
  {
    region: "Los Ríos",
    numero: "XIV",
    provincias: [
      {
        nombre: "Valdivia",
        comunas: ["Valdivia", "Corral", "Lanco", "Los Lagos", "Máfil", "Mariquina", "Paillaco", "Panguipulli"],
      },
      {
        nombre: "Ranco",
        comunas: ["La Unión", "Futrono", "Lago Ranco", "Río Bueno"],
      },
    ],
  },
  {
    region: "Los Lagos",
    numero: "X",
    provincias: [
      {
        nombre: "Llanquihue",
        comunas: ["Puerto Montt", "Calbuco", "Cochamó", "Fresia", "Frutillar", "Los Muermos", "Llanquihue", "Maullín", "Puerto Varas"],
      },
      {
        nombre: "Chiloé",
        comunas: ["Castro", "Ancud", "Chonchi", "Curaco de Vélez", "Dalcahue", "Puqueldón", "Queilén", "Quellón", "Quemchi", "Quinchao"],
      },
      {
        nombre: "Osorno",
        comunas: ["Osorno", "Puerto Octay", "Purranque", "Puyehue", "Río Negro", "San Juan de la Costa", "San Pablo"],
      },
      {
        nombre: "Palena",
        comunas: ["Chaitén", "Futaleufú", "Hualaihué", "Palena"],
      },
    ],
  },
  {
    region: "Aysén del General Carlos Ibáñez del Campo",
    numero: "XI",
    provincias: [
      {
        nombre: "Coyhaique",
        comunas: ["Coihaique", "Lago Verde"],
      },
      {
        nombre: "Aisén",
        comunas: ["Aisén", "Cisnes", "Guaitecas"],
      },
      {
        nombre: "Capitán Pratt",
        comunas: ["Cochrane", "O'Higgins", "Tortel"],
      },
      {
        nombre: "General Carrera",
        comunas: ["Chile Chico", "Río Ibáñez"],
      },
    ],
  },
  {
    region: "Magallanes",
    numero: "XII",
    provincias: [
      {
        nombre: "Magallanes",
        comunas: ["Punta Arenas", "Laguna Blanca", "Río Verde", "San Gregorio"],
      },
      {
        nombre: "Antártica Chilena",
        comunas: ["Cabo de Hornos", "Antártica"],
      },
      {
        nombre: "Tierra del Fuego",
        comunas: ["Porvenir", "Primavera", "Timaukel"],
      },
      {
        nombre: "Última Esperanza",
        comunas: ["Natales", "Torres del Paine"],
      },
    ],
  },
  {
    region: "Metropolitana",
    numero: "XIII",
    provincias: [
      {
        nombre: "Santiago",
        comunas: ["Santiago", "Cerrillos", "Cerro Navia", "Conchalí", "El Bosque", "Estación Central", "Huechuraba", "Independencia", "La Cisterna", "La Florida", "La Granja", "La Pintana", "La Reina", "Las Condes", "Lo Barnechea", "Lo Espejo", "Lo Prado", "Macul", "Maipú", "Ñuñoa", "Pedro Aguirre Cerda", "Peñalolén", "Providencia", "Pudahuel", "Quilicura", "Quinta Normal", "Recoleta", "Renca", "San Joaquín", "San Miguel", "San Ramón", "Vitacura"],
      },
      {
        nombre: "Cordillera",
        comunas: ["Puente Alto", "Pirque", "San José de Maipo"],
      },
      {
        nombre: "Chacabuco",
        comunas: ["Colina", "Lampa", "Tiltil"],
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
    ],
  },
];
