export const FRASES_MOTIVACIONALES: string[] = [
  "Cada evento que armamos es la mejor noche de la vida de alguien.",
  "Los detalles chicos son los que la gente recuerda.",
  "Hoy es un buen día para cerrar una cotización pendiente.",
  "Un cliente feliz trae dos clientes nuevos.",
  "La organización de hoy es la fiesta perfecta del sábado.",
  "Revisa la agenda — un evento bien planificado empieza semanas antes.",
  "Cada solicitud nueva es una historia que todavía no empezamos a contar.",
  "La puntualidad en la logística es la que nadie nota, hasta que falla.",
];

export function fraseDelDia(semilla: number): string {
  const indice = semilla % FRASES_MOTIVACIONALES.length;
  return FRASES_MOTIVACIONALES[indice];
}
