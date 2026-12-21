import type { AvatarConfiguration, AvatarId, PanelId } from "./types";

const now = () => new Date().toISOString();

export function createDefaultAvatar(userId: string, panel: PanelId = "A", base: AvatarId = panel === "A" ? "girl" : "boy"): AvatarConfiguration {
  const timestamp = now();
  return {
    id: `avatar_${panel}_${Date.now()}`,
    userId,
    name: panel === "A" ? "My Avatar" : "Conversation Partner",
    base,
    body: { shape: "balanced", height: "average", build: "medium" },
    skinTone: "warm",
    face: { shape: "oval", jaw: "soft", cheeks: "natural", eyes: "almond", eyeSize: "medium", brows: "natural", nose: "straight", mouth: "soft", ears: "natural" },
    hair: { style: base === "girl" ? "shoulder" : "short", texture: "wavy", color: "black" },
    eyes: { color: "brown", glasses: "none", browColor: "black" },
    clothing: { style: "professional", color: base === "girl" ? "lavender" : "blue", pattern: "solid" },
    accessories: [],
    earrings: "none",
    facialDetails: { facialHair: base === "boy" ? "trimmed" : "none", makeup: base === "girl" ? "natural" : "none", freckles: false, beautyMark: false },
    background: { style: "minimal", color: "lavender" },
    expression: "friendly",
    voice: base === "girl" ? "female" : "male",
    previewRef: base,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export const AVATAR_PRESETS: Record<string, Partial<AvatarConfiguration>> = {
  Casual: { clothing: { style: "t-shirt", color: "blue", pattern: "solid" }, expression: "friendly", accessories: [] },
  Professional: { clothing: { style: "formal", color: "navy", pattern: "solid" }, expression: "professional", accessories: ["watch"] },
  Student: { clothing: { style: "hoodie", color: "lavender", pattern: "solid" }, expression: "happy", accessories: ["headphones"] },
  Traveler: { clothing: { style: "jacket", color: "green", pattern: "solid" }, expression: "excited", accessories: ["cap", "watch"] },
  Stylized: { clothing: { style: "jacket", color: "purple", pattern: "geometric" }, expression: "excited", accessories: ["glasses"] },
  Minimal: { clothing: { style: "shirt", color: "gray", pattern: "solid" }, expression: "calm", accessories: [] },
  Traditional: { clothing: { style: "traditional", color: "gold", pattern: "woven" }, expression: "friendly", accessories: ["earrings"] },
};

export function cloneAvatar(avatar: AvatarConfiguration, name = `${avatar.name} Copy`): AvatarConfiguration {
  const timestamp = now();
  return { ...structuredClone(avatar), id: `avatar_${Date.now()}`, name, createdAt: timestamp, updatedAt: timestamp };
}