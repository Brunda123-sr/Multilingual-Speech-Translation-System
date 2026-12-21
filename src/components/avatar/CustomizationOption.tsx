import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function CustomizationOption({ label, selected, onClick, swatch, icon: Icon, preview }: { label: string; selected: boolean; onClick: () => void; swatch?: string; icon?: LucideIcon; preview?: ReactNode }) {
  return <button type="button" aria-pressed={selected} aria-label={`Select ${label}`} onClick={onClick} className={cn("relative flex min-h-24 min-w-24 flex-col items-center justify-center gap-2 rounded-lg border bg-card text-card-foreground p-3 text-center text-xs font-medium capitalize transition hover:border-primary hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring", selected && "border-primary bg-secondary text-primary ring-2 ring-primary/15")}>
    {selected && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5" />}
    {preview ?? (swatch ? <span className={cn("h-10 w-10 rounded-full border shadow-inner", swatch)} /> : Icon ? <Icon className="h-7 w-7" /> : <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-sm font-bold">{label.slice(0, 2)}</span>)}
    <span>{label}</span>
  </button>;
}