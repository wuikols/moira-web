import Image from "next/image";
import { cn } from "@/lib/utils";

export default function Logo({
  className,
  priority,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <>
      <Image
        src="/images/MoirasProducciones-logoLetraNegra.svg"
        alt="Moiras Producciones"
        width={1460}
        height={639}
        priority={priority}
        className={cn("h-9 w-auto dark:hidden", className)}
      />
      <Image
        src="/images/MoirasProducciones-logoLetraBlanca.svg"
        alt="Moiras Producciones"
        width={1460}
        height={639}
        priority={priority}
        className={cn("hidden h-9 w-auto dark:block", className)}
      />
    </>
  );
}
