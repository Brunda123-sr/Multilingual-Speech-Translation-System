import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";

export function LanguageSelector({
  id,
  label = "Target language",
  value,
  onChange,
}: {
  id: string;
  label?: string;
  value: LanguageCode;
  onChange: (value: LanguageCode) => void;
  showRecognitionHint?: boolean;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label
        htmlFor={id}
        className="block text-xs font-medium leading-5 text-muted-foreground"
      >
        {label}
      </Label>

      <Select
        value={value}
        onValueChange={(v) => onChange(v as LanguageCode)}
      >
        <SelectTrigger
          id={id}
          className="h-10 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-sm"
        >
          <SelectValue placeholder="Select a language" />
        </SelectTrigger>

        <SelectContent
          position="popper"
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          avoidCollisions={true}
          className="z-50 max-h-[min(300px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] rounded-xl border border-border bg-popover shadow-lg !animate-none !transition-none"
        >
          {LANGUAGES.map((lang) => (
            <SelectItem
              key={lang.code}
              value={lang.code}
              className="min-h-10 cursor-pointer py-2 pr-8 text-sm"
            >
              {lang.displayLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}