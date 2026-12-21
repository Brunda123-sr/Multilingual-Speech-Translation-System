import { motion } from "motion/react";
import girlAvatar from "@/assets/avatar-girl.jpg";
import boyAvatar from "@/assets/avatar-boy.jpg";
import { LayeredAvatar } from "@/components/avatar/LayeredAvatar";
import type { AvatarConfiguration, AvatarId, AvatarState } from "@/lib/types";
import { cn } from "@/lib/utils";

export const AVATAR_SOURCES: Record<AvatarId, string> = {
  girl: girlAvatar,
  boy: boyAvatar,
};

export const AVATAR_STATE_LABEL: Record<AvatarState, string> = {
  idle: "Idle",
  listening: "Listening",
  processing: "Processing",
  translating: "Translating",
  speaking: "Speaking",
};

const RING: Record<AvatarState, string> = {
  idle: "ring-border",
  listening: "ring-primary",
  processing: "ring-softblue",
  translating: "ring-lavender",
  speaking: "ring-success",
};

const sizes = { sm: "h-16 w-16", md: "h-24 w-24", lg: "h-36 w-36" } as const;

export function AvatarAnimation({
  avatar,
  config,
  state = "idle",
  size = "md",
  showLabel = true,
}: {
  avatar: AvatarId;
  config?: AvatarConfiguration | undefined;
  state?: AvatarState;
  size?: keyof typeof sizes;
  showLabel?: boolean;
}) {
  const animate =
    state === "listening"
      ? { scale: [1, 1.06, 1], y: 0, rotate: 0 }
      : state === "processing"
        ? { rotate: [0, -3, 3, 0], scale: 1, y: 0 }
        : state === "translating"
          ? { y: [0, -6, 0], scale: 1, rotate: 0 }
          : state === "speaking"
            ? { scale: [1, 1.03, 0.99, 1], y: 0, rotate: 0 }
            : { scale: [1, 1.015, 1], y: 0, rotate: 0 };

  const duration = state === "listening" ? 0.9 : state === "speaking" ? 0.45 : state === "idle" ? 3.2 : 1.2;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        {state !== "idle" && (
          <motion.span
            aria-hidden
            className={cn(
              "absolute inset-0 rounded-full",
              state === "listening" ? "bg-primary/20" : "bg-lavender/30",
            )}
            animate={{ scale: [1, 1.35], opacity: [0.55, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <motion.div
          animate={animate}
          transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
          className={cn("relative overflow-hidden rounded-full bg-secondary ring-4 ring-offset-2 ring-offset-background transition-colors", sizes[size], RING[state])}
        >
        {config ? <LayeredAvatar avatar={config} state={state} className="h-full w-full" /> : <motion.img
          src={AVATAR_SOURCES[avatar]}
          alt={`${avatar === "girl" ? "Woman" : "Man"} avatar, ${AVATAR_STATE_LABEL[state]}`}
          width={1024}
          height={1024}
          loading="lazy"
          className="h-full w-full object-cover"
        />}
        {state === "processing" && <span aria-hidden className="absolute right-1 top-1 rounded-full bg-card/90 px-1.5 py-0.5 text-[8px] font-bold text-primary">•••</span>}
        </motion.div>
        {state === "speaking" && (
          <div className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-end gap-0.5 rounded-full bg-card px-2 py-1 shadow-soft">
            {[0, 1, 2, 3].map((i) => (
              <motion.span
                key={i}
                className="w-0.5 rounded-full bg-success"
                animate={{ height: [4, 12, 6, 14, 4] }}
                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.12 }}
              />
            ))}
          </div>
        )}
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-muted-foreground" aria-live="polite">
          {AVATAR_STATE_LABEL[state]}
        </span>
      )}
    </div>
  );
}
