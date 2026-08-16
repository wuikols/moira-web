import type { LucideIcon } from "lucide-react";

export default function WidgetCardKPI({
  icon: Icon,
  value,
  label,
  colorClass = "bg-primary/10 text-primary",
}: {
  icon: LucideIcon;
  value: number | string;
  label: string;
  colorClass?: string;
}) {
  return (
    <div className="flex items-center gap-4 p-5 bg-card rounded-xl border border-border h-full">
      <div className={`flex items-center justify-center w-11 h-11 rounded-lg shrink-0 ${colorClass}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground leading-none">{value}</p>
        <p className="text-sm text-muted-foreground mt-1">{label}</p>
      </div>
    </div>
  );
}
