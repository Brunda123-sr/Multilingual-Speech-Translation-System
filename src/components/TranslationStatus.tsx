import { motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type PipelineStage =
  | "idle"
  | "listening"
  | "transcribing"
  | "detecting"
  | "translating"
  | "synthesizing"
  | "playing"
  | "done"
  | "error";

const STEPS: { key: PipelineStage; label: string }[] = [
  { key: "listening", label: "Listening…" },
  { key: "transcribing", label: "Converting speech to text…" },
  { key: "detecting", label: "Detecting language…" },
  { key: "translating", label: "Translating…" },
  { key: "synthesizing", label: "Generating speech…" },
  { key: "playing", label: "Playing translation…" },
];

const order = STEPS.map((s) => s.key);

export function TranslationStatus({ stage }: { stage: PipelineStage }) {
  if (stage === "idle") return null;
  const currentIndex = order.indexOf(stage);

  return (
    <motion.ol
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-1.5 rounded-xl border border-border bg-secondary/50 p-3"
      aria-live="polite"
    >
      {STEPS.map((step, index) => {
        const done = stage === "done" || (currentIndex > -1 && index < currentIndex);
        const active = step.key === stage;
        return (
          <li
            key={step.key}
            className={cn(
              "flex items-center gap-2 text-xs",
              active ? "font-semibold text-primary" : done ? "text-muted-foreground" : "text-muted-foreground/50",
            )}
          >
            {done ? (
              <Check className="h-3.5 w-3.5 text-success" aria-hidden />
            ) : active ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden />
            )}
            {step.label}
          </li>
        );
      })}
    </motion.ol>
  );
}
