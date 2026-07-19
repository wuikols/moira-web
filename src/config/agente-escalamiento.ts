/**
 * Si el cliente escribe cualquiera de estas frases, la conversación escala a
 * humano de inmediato, sin pasar por el modelo de IA. Editable sin tocar
 * lógica del bot.
 */
export const FRASES_ESCALAMIENTO = [
  "hablar con alguien",
  "hablar con una persona",
  "hablar con un humano",
  "quiero hablar con",
  "ejecutivo",
  "persona real",
  "no entiendes",
  "no me entiendes",
  "no eres una persona",
  "eres un bot",
  "eres un robot",
];

/**
 * Revisa si el texto del cliente coincide con alguna frase de escalamiento.
 * Comparación insensible a mayúsculas/tildes básicas. Devuelve la frase que
 * coincidió (para dejarla como motivo del escalamiento) o null si no aplica.
 */
export function coincideEscalamiento(texto: string): string | null {
  const normalizado = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

  for (const frase of FRASES_ESCALAMIENTO) {
    const fraseNormalizada = frase
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    if (normalizado.includes(fraseNormalizada)) {
      return frase;
    }
  }
  return null;
}
