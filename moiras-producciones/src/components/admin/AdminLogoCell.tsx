import Link from "next/link";
import Image from "next/image";
import Logo from "@/components/layout/Logo";

interface Props {
  collapsed: boolean;
}

/**
 * Celda de logo en la intersección header+sidebar (Etapa D9, decisión #3;
 * feedback del cliente 2026-07-12: el control de colapsar se movió al
 * header, junto a las migas de pan, para darle todo el espacio a esta
 * celda al logo). Colapsado, muestra únicamente el ícono de Moiras.
 */
export default function AdminLogoCell({ collapsed }: Props) {
  return (
    <Link href="/admin" className="flex items-center justify-center h-full px-3">
      {collapsed ? (
        <Image src="/images/Favicon.png" alt="Moiras Producciones" width={36} height={36} className="h-9 w-9" />
      ) : (
        <Logo className="h-14 max-w-full" />
      )}
    </Link>
  );
}
