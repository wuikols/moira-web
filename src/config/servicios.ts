import type { Servicio } from "@/types";

export const SERVICIOS: Servicio[] = [
  {
    slug: "planificacion-estrategica",
    titulo: "Planificación Estratégica y Diseño de Conceptos",
    descripcion_corta:
      "Definición de visión, objetivos y flujo de trabajo para que tu evento arranque con un plan sólido.",
    descripcion_larga:
      "Antes de montar un solo escenario, diseñamos el concepto completo de tu evento: objetivos, experiencia del asistente, cronograma y flujo operativo. Coordinamos a todos los proveedores bajo un mismo plan para que la ejecución sea impecable de principio a fin.",
    icono: "Compass",
    imagen_hero: "/images/nosotros-equipo-v2.png",
    features: [
      "Definición de objetivos y visión del evento",
      "Diseño de flujo de trabajo y cronograma maestro",
      "Coordinación centralizada de proveedores",
      "Plan de contingencia ante imprevistos",
      "Reuniones de seguimiento periódicas",
      "Presencia y dirección el día del evento",
    ],
  },
  {
    slug: "decoracion-ambientacion",
    titulo: "Decoración de Eventos y Ambientación",
    descripcion_corta:
      "Diseño floral, mobiliario y creación de atmósferas que transforman cualquier espacio.",
    descripcion_larga:
      "Creamos atmósferas a la medida de tu evento, desde centros de mesa florales hasta la selección de mobiliario y texturas. Cada elemento decorativo se piensa como parte de una experiencia visual coherente con tu marca o tu historia.",
    icono: "Flower2",
    imagen_hero: "/images/servicio-decoracion-eventos-v2.png",
    features: [
      "Diseño floral y centros de mesa personalizados",
      "Selección y arriendo de mobiliario",
      "Arcos, estructuras y elementos decorativos",
      "Montaje y desmontaje incluidos",
      "Visita previa al lugar",
      "Propuesta de ambientación a medida",
    ],
  },
  {
    slug: "montaje-escenarios",
    titulo: "Montaje, Escenarios y Estructuras",
    descripcion_corta:
      "Ingeniería de montaje, tarimas y soportes técnicos para producciones de cualquier escala.",
    descripcion_larga:
      "Diseñamos y levantamos la infraestructura física de tu evento: escenarios, tarimas, truss y estructuras de carga certificadas. Nuestro equipo técnico garantiza montajes seguros y a tiempo, sin importar el tamaño de la producción.",
    icono: "Construction",
    imagen_hero: "/images/servicio-montaje-escenarios-v2.png",
    features: [
      "Diseño y cálculo estructural de escenarios",
      "Truss y sistemas de rigging certificados",
      "Tarimas y pasarelas a medida",
      "Soportes técnicos para audio, luces y pantallas",
      "Cuadrilla de montaje y desmontaje",
      "Cumplimiento de normativas de seguridad",
    ],
  },
  {
    slug: "sonido-acustica",
    titulo: "Ingeniería de Sonido y Acústica",
    descripcion_corta:
      "Sistemas de audio, microfonía y control acústico para que cada palabra y nota se escuche perfecta.",
    descripcion_larga:
      "Diseñamos sistemas de sonido a la medida del recinto y del tipo de evento, desde ceremonias íntimas hasta producciones masivas. Control de acústica, microfonía inalámbrica y monitoreo en vivo aseguran una experiencia sonora impecable.",
    icono: "AudioLines",
    imagen_hero: "/images/servicio-sonido-acustica-v2.png",
    features: [
      "Diseño de sistema de audio según el recinto",
      "Microfonía inalámbrica y de solapa",
      "Control y mezcla en vivo",
      "Tratamiento acústico del espacio",
      "Monitores de escenario para artistas",
      "Técnico de sonido durante todo el evento",
    ],
  },
  {
    slug: "iluminacion-efectos",
    titulo: "Iluminación Dinámica y Efectos Especiales",
    descripcion_corta:
      "Diseño de iluminación, proyecciones láser y efectos que le dan carácter a cada momento.",
    descripcion_larga:
      "La iluminación construye la atmósfera emocional de tu evento. Diseñamos programas de luces dinámicas, proyecciones y efectos especiales sincronizados con la música y los momentos clave de la noche.",
    icono: "Sparkles",
    imagen_hero: "/images/servicio-iluminacion-efectos-v2.png",
    features: [
      "Diseño de iluminación arquitectónica y de pista",
      "Cabezas móviles y efectos robóticos",
      "Proyecciones láser sincronizadas",
      "Máquinas de humo y efectos especiales",
      "Programación a medida del evento",
      "Operador de iluminación en vivo",
    ],
  },
  {
    slug: "audiovisual-pantallas",
    titulo: "Audiovisual y Pantallas de Gran Formato",
    descripcion_corta:
      "Contenido visual, pantallas LED gigantes y streaming para producciones de alto impacto.",
    descripcion_larga:
      "Integramos pantallas LED de gran formato, proyección y transmisión en vivo para que tu evento llegue a cada rincón del recinto y más allá. Producimos contenido visual a medida para cada momento del programa.",
    icono: "MonitorPlay",
    imagen_hero: "/images/servicio-audiovisual-pantallas-v2.png",
    features: [
      "Pantallas LED de gran formato",
      "Producción de contenido visual a medida",
      "Streaming y transmisión en vivo",
      "Operación técnica durante el evento",
      "Integración con iluminación y sonido",
      "Repetidoras para recintos grandes",
    ],
  },
  {
    slug: "fotografia-cobertura",
    titulo: "Fotografía Profesional y Cobertura",
    descripcion_corta:
      "Tomas de alta calidad, retratos y documentación completa de tu evento.",
    descripcion_larga:
      "Nuestro equipo de fotógrafos documenta tu evento con un enfoque editorial, capturando tanto los grandes momentos como los detalles que se sienten fáciles de olvidar. Entregamos una galería digital editada en alta resolución.",
    icono: "Camera",
    imagen_hero: "/images/servicio-fotografia-matrimonio-v2.png",
    features: [
      "Cobertura completa del evento",
      "Retratos individuales y grupales",
      "Edición profesional con estética editorial",
      "Galería digital en alta resolución",
      "Segundo fotógrafo disponible",
      "Entrega en 30 días hábiles",
    ],
  },
  {
    slug: "video-edicion",
    titulo: "Video Cinematográfico y Edición",
    descripcion_corta:
      "Producción de video estilo cine, motion graphics y edición para revivir cada momento.",
    descripcion_larga:
      "Producimos piezas audiovisuales de nivel cinematográfico, desde el resumen de highlights hasta el registro completo del evento. Motion graphics, corrección de color y una banda sonora a medida completan cada entrega.",
    icono: "Clapperboard",
    imagen_hero: "/images/servicio-video-cinematografico-v2.png",
    features: [
      "Filme de highlights de 3 a 5 minutos",
      "Registro completo del evento",
      "Motion graphics y animaciones",
      "Corrección de color profesional",
      "Drone aéreo (sujeto a disponibilidad y permisos)",
      "Entrega en formato 4K",
    ],
  },
  {
    slug: "banqueteria-catering",
    titulo: "Banquetería Gourmet y Catering",
    descripcion_corta:
      "Menús personalizados, servicio y hospitalidad para sorprender a cada invitado.",
    descripcion_larga:
      "Diseñamos experiencias gastronómicas a la medida de tu evento, desde cócteles de bienvenida hasta banquetes de varios tiempos. Trabajamos con chefs y equipos de servicio que cuidan cada detalle de la hospitalidad.",
    icono: "ChefHat",
    imagen_hero: "/images/servicio-banqueteria-catering-v2.png",
    features: [
      "Menús personalizados según el evento",
      "Opciones para dietas especiales",
      "Servicio de garzones y bartenders",
      "Montaje de mesas y vajilla",
      "Degustación previa incluida",
      "Coordinación con el venue",
    ],
  },
  {
    slug: "espectaculo-talento",
    titulo: "Espectáculo, Animación y Talento",
    descripcion_corta:
      "Booking de artistas, coreografía y entretenimiento para que la noche no se detenga.",
    descripcion_larga:
      "Gestionamos el booking de artistas, animadores y espectáculos en vivo, desde bandas y DJs hasta números coreográficos y shows especiales. Cuidamos cada detalle del rider técnico y la producción en escena.",
    icono: "Drama",
    imagen_hero: "/images/servicio-espectaculo-talento-v2.png",
    features: [
      "Booking de artistas y bandas en vivo",
      "DJs y animadores para pista",
      "Coreografías y shows especiales",
      "Gestión de rider técnico",
      "Coordinación de horarios en escena",
      "Producción integral del show",
    ],
  },
];

export function getServicio(slug: string): Servicio | undefined {
  return SERVICIOS.find((s) => s.slug === slug);
}

export function getSlugs(): string[] {
  return SERVICIOS.map((s) => s.slug);
}
