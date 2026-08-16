import { fraseDelDia } from "@/config/frases-motivacionales";

const ZONA = "America/Santiago";

function saludoPorHora(hora: number): string {
  if (hora < 6) return "Buenas noches";
  if (hora < 12) return "Buenos días";
  if (hora < 20) return "Buenas tardes";
  return "Buenas noches";
}

function primerNombre(nombreCompleto: string): string {
  return nombreCompleto.trim().split(/\s+/)[0] ?? nombreCompleto;
}

export default function SaludoDashboard({ nombre }: { nombre: string }) {
  const ahora = new Date();
  const hora = Number(
    new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "numeric", hour12: false }).format(ahora)
  );
  const fecha = new Intl.DateTimeFormat("es-CL", {
    timeZone: ZONA,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(ahora);
  const fechaCapitalizada = fecha.charAt(0).toUpperCase() + fecha.slice(1);

  // Semilla determinística por día (no aleatoriedad real) — misma frase en
  // servidor y cliente para el mismo día, evita mismatch de hidratación.
  const diasDesdeEpoch = Math.floor(ahora.getTime() / 86_400_000);
  const frase = fraseDelDia(diasDesdeEpoch);

  return (
    <div className="mb-8">
      <p className="text-sm text-primary font-medium mb-1">{fechaCapitalizada}</p>
      <h1 className="text-2xl md:text-3xl font-bold text-foreground">
        {saludoPorHora(hora)}, {primerNombre(nombre)} 👋
      </h1>
      <p className="text-sm text-muted-foreground mt-1">{frase}</p>
    </div>
  );
}
