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
    faq: [
      {
        pregunta: "¿En qué momento debo contratar la planificación estratégica?",
        respuesta:
          "Idealmente antes de reservar el lugar y a los otros proveedores — así el plan maestro guía esas decisiones desde el principio, en vez de acomodarse después a compromisos ya tomados.",
      },
      {
        pregunta: "¿Coordinan directamente con proveedores que yo ya contraté?",
        respuesta:
          "Sí, nos integramos al equipo completo (florista, banda, venue, etc.) bajo un mismo cronograma para que todos trabajen coordinados el día del evento, no en paralelo.",
      },
      {
        pregunta: "¿Qué pasa si algo no sale según el plan el día del evento?",
        respuesta:
          "Cada plan incluye un protocolo de contingencia para los imprevistos más comunes, y nuestro equipo está presente el día del evento con autoridad para resolver sobre la marcha.",
      },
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
    faq: [
      {
        pregunta: "¿Puedo llevar mis propias flores o elementos decorativos?",
        respuesta:
          "Sí, los integramos al diseño general sin problema — muchas parejas y familias tienen piezas con valor sentimental que quieren incluir, y las incorporamos a la propuesta.",
      },
      {
        pregunta: "¿Con cuánta anticipación necesitan ver el lugar del evento?",
        respuesta:
          "Recomendamos la visita al menos un mes antes, para medir espacios, revisar accesos y definir el montaje sin sorpresas el mismo día.",
      },
      {
        pregunta: "¿El arriendo de mobiliario incluye montaje y retiro?",
        respuesta:
          "Sí, el precio del arriendo siempre incluye la instalación antes del evento y el retiro al finalizar — no tienes que coordinar nada de eso por tu cuenta.",
      },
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
    faq: [
      {
        pregunta: "¿Qué normativas de seguridad certifican sus estructuras?",
        respuesta:
          "Nuestros cálculos de carga y sistemas de rigging siguen las normativas chilenas de estructuras temporales, con cuadrillas certificadas que revisan cada montaje antes de habilitarlo.",
      },
      {
        pregunta: "¿Cuánto tiempo antes del evento arman el escenario?",
        respuesta:
          "Depende de la escala, pero como referencia un escenario mediano se monta el día previo, dejando tiempo para pruebas técnicas de sonido e iluminación antes de que lleguen los invitados.",
      },
      {
        pregunta: "¿Pueden montar en recintos al aire libre con viento o lluvia?",
        respuesta:
          "Sí, calculamos las estructuras considerando las condiciones climáticas del lugar y la época del año, incluyendo anclajes y coberturas cuando el recinto lo requiere.",
      },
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
    faq: [
      {
        pregunta: "¿El sistema de sonido se adapta al tamaño del recinto?",
        respuesta:
          "Sí, diseñamos la configuración de parlantes y potencia según el espacio y la cantidad de invitados — no usamos el mismo equipo para una ceremonia íntima que para un salón de 300 personas.",
      },
      {
        pregunta: "¿Incluyen micrófono para discursos o votos, además de la música?",
        respuesta:
          "Sí, la microfonía inalámbrica para discursos, votos o presentaciones va incluida junto con el sistema de música — se coordina el momento exacto en que cada uno entra en el programa.",
      },
      {
        pregunta: "¿Qué pasa si el lugar tiene mala acústica (eco, techos altos)?",
        respuesta:
          "Hacemos tratamiento acústico del espacio antes del evento para corregir esos problemas, y ajustamos la ecualización en vivo durante la mezcla.",
      },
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
    faq: [
      {
        pregunta: "¿La iluminación se sincroniza con la música en tiempo real?",
        respuesta:
          "Programamos la mayoría de las escenas de antemano para los momentos clave (primer baile, torta, discursos), pero el operador ajusta en vivo según cómo se va dando la noche.",
      },
      {
        pregunta: "¿Usan máquinas de humo incluso en espacios cerrados?",
        respuesta:
          "Sí, adaptamos el tipo y la cantidad de efecto según la ventilación del recinto y las normas del lugar, para que se vea bien sin activar alarmas ni incomodar a los invitados.",
      },
      {
        pregunta: "¿Puedo pedir colores que combinen con la paleta de mi evento?",
        respuesta:
          "Sí, definimos la paleta de luces junto contigo o con quien esté a cargo de la decoración, para que todo el ambiente visual sea coherente.",
      },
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
    faq: [
      {
        pregunta: "¿Puedo transmitir mi evento en vivo para invitados que no asistan?",
        respuesta:
          "Sí, ofrecemos streaming privado para familiares o amigos que no puedan llegar, con un link que solo ellos reciben.",
      },
      {
        pregunta: "¿Ustedes producen el contenido para las pantallas o debo entregarlo yo?",
        respuesta:
          "Podemos producirlo desde cero (video de bienvenida, línea de tiempo de fotos, etc.) o trabajar con material que ya tengas — lo definimos según tu presupuesto y tiempo disponible.",
      },
      {
        pregunta: "¿Qué tan grandes pueden ser las pantallas LED según el recinto?",
        respuesta:
          "Calculamos el tamaño según la distancia de los invitados más lejanos al escenario, para que el contenido se vea nítido desde cualquier punto del salón.",
      },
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
    faq: [
      {
        pregunta: "¿Cuántas fotos entregan de un evento completo?",
        respuesta:
          "En promedio entre 300 y 500 fotos editadas, dependiendo de la duración del evento y la cantidad de momentos a cubrir — suficiente para contar toda la historia sin repetir tomas.",
      },
      {
        pregunta: "¿Puedo pedir una lista de tomas que no me quiera perder?",
        respuesta:
          "Sí, te pedimos justamente eso antes del evento: familiares clave, momentos específicos, detalles que te importan — así el fotógrafo llega con un mapa claro del día.",
      },
      {
        pregunta: "¿Las fotos se entregan editadas o en bruto también?",
        respuesta:
          "La entrega final es la galería editada con estética editorial. Las fotos en bruto (sin editar) no se entregan, ya que forman parte del proceso de selección y curatoría.",
      },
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
    faq: [
      {
        pregunta: "¿Cuál es la diferencia entre el filme de highlights y el registro completo?",
        respuesta:
          "El filme de highlights es un resumen editado de 3 a 5 minutos con lo más emotivo del día, pensado para compartir. El registro completo es el evento entero, útil para revivir cada momento en detalle.",
      },
      {
        pregunta: "¿Puedo elegir la música de fondo del video final?",
        respuesta:
          "Sí, podemos trabajar con canciones que tengan un significado para ti, respetando los límites de licencia de cada plataforma donde vayas a compartir el video.",
      },
      {
        pregunta: "¿El drone se puede usar en cualquier recinto?",
        respuesta:
          "Depende de los permisos y restricciones de vuelo del lugar (cercanía a aeropuertos, espacios cerrados, etc.) — lo confirmamos como parte de la visita previa al recinto.",
      },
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
    faq: [
      {
        pregunta: "¿Tienen opciones para vegetarianos, veganos o alergias?",
        respuesta:
          "Sí, diseñamos el menú considerando cualquier restricción alimentaria de tus invitados — solo necesitamos saber los casos con anticipación para planificarlos bien.",
      },
      {
        pregunta: "¿La degustación previa tiene costo adicional?",
        respuesta:
          "No, la degustación va incluida en el servicio de banquetería — es tu oportunidad de ajustar el menú antes de confirmarlo definitivamente.",
      },
      {
        pregunta: "¿El servicio incluye barra de tragos o solo la comida?",
        respuesta:
          "La barra de tragos y bartenders se cotiza como parte del servicio de banquetería si la necesitas — se define junto con el menú según el estilo de tu evento.",
      },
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
    faq: [
      {
        pregunta: "¿Puedo elegir o sugerir el artista?",
        respuesta:
          "Sí, si ya tienes a alguien en mente coordinamos directamente con esa persona o banda. Si no, te proponemos opciones según tu presupuesto y el estilo de tu evento.",
      },
      {
        pregunta: "¿Coordinan el horario del show con el resto del programa?",
        respuesta:
          "Sí, integramos el rider y los horarios del artista al cronograma general del evento, para que el show entre justo cuando corresponde entre cena, discursos y baile.",
      },
      {
        pregunta: "¿Qué pasa si el artista necesita equipo técnico especial?",
        respuesta:
          "Gestionamos el rider técnico completo del artista (sonido, iluminación, escenario) como parte de la producción del show, coordinándolo con nuestros propios equipos técnicos.",
      },
    ],
  },
];

export function getServicio(slug: string): Servicio | undefined {
  return SERVICIOS.find((s) => s.slug === slug);
}

export function getSlugs(): string[] {
  return SERVICIOS.map((s) => s.slug);
}
