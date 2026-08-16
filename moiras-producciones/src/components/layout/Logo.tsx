import { cn } from "@/lib/utils";

/**
 * Logo del sitio. Apunta a /api/logo/[variante], que redirige al logo
 * configurado desde el panel (Ajustes → Empresa y sitio) o al original si no
 * hay ninguno — así el logo es cambiable sin tocar código y este componente
 * sigue siendo usable desde componentes cliente y servidor por igual.
 */
export default function Logo({
  className,
  priority,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/api/logo/claro"
        alt="Moiras Producciones"
        fetchPriority={priority ? "high" : undefined}
        className={cn("h-9 w-auto dark:hidden", className)}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/api/logo/oscuro"
        alt="Moiras Producciones"
        fetchPriority={priority ? "high" : undefined}
        className={cn("hidden h-9 w-auto dark:block", className)}
      />
    </>
  );
}
