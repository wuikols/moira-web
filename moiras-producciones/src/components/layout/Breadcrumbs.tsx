import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumbs({
  items,
  light = false,
}: {
  items: BreadcrumbItem[];
  /** Usar sobre fotografías con scrim oscuro fijo, independiente del tema del sitio */
  light?: boolean;
}) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol
        className={cn(
          "flex flex-wrap items-center gap-1.5",
          light ? "text-white/60" : "text-muted-foreground"
        )}
      >
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden />}
            {item.href ? (
              <Link
                href={item.href}
                className={cn("transition-colors", light ? "hover:text-white" : "hover:text-foreground")}
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className={light ? "text-white" : "text-foreground"}>
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
