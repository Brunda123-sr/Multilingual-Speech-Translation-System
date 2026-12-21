import { motion } from "motion/react";
import { LayeredAvatar } from "@/components/avatar/LayeredAvatar";
import type { AvatarConfiguration, AvatarState } from "@/lib/types";

export function AvatarPreview({ avatar, state, angle = 0 }: { avatar: AvatarConfiguration; state: AvatarState; angle?: number }) {
  return <motion.div layout className="relative aspect-square w-full max-w-xl overflow-hidden rounded-2xl border bg-card shadow-soft">
    <motion.div className="h-full w-full" animate={{ rotateY: angle }} transition={{ type: "spring", stiffness: 140, damping: 18 }}>
      <LayeredAvatar avatar={avatar} state={state} className="h-full w-full" />
    </motion.div>
    <div className="absolute bottom-4 left-4 rounded-full bg-card/90 px-3 py-1 text-xs font-medium capitalize text-navy shadow-soft">{state} · {avatar.expression} · {avatar.voice} voice</div>
  </motion.div>;
}