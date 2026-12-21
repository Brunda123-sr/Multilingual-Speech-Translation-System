import type { LanguageCode } from "./languages";

export type AvatarId = "girl" | "boy";

export type AvatarState = "idle" | "listening" | "processing" | "translating" | "speaking";

export type PanelId = "A" | "B";

export type AvatarVoice = "female" | "male" | "neutral";
export type AvatarExpression = "friendly" | "happy" | "neutral" | "professional" | "excited" | "calm";

export interface AvatarConfiguration {
  id: string;
  userId: string;
  name: string;
  base: AvatarId;
  body: { shape: string; height: string; build: string };
  skinTone: string;
  face: { shape: string; jaw: string; cheeks: string; eyes: string; eyeSize: string; brows: string; nose: string; mouth: string; ears: string };
  hair: { style: string; texture: string; color: string };
  eyes: { color: string; glasses: string; browColor?: string };
  clothing: { style: string; color: string; pattern: string };
  accessories: string[];
  earrings?: string;
  facialDetails: { facialHair: string; makeup: string; freckles: boolean; beautyMark: boolean };
  background: { style: string; color: string };
  expression: AvatarExpression;
  voice: AvatarVoice;
  previewRef: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  email: string;
  displayName: string;
  avatar: AvatarId | null;
}

export interface AppSettings {
  defaultTargetLanguage: LanguageCode;
  volume: number;
  speechRate: number;
  autoPlayTranslation: boolean;
  preferredMicId: string;
}

export interface ConversationMessage {
  id: string;
  userId?: string | undefined;
  panel: PanelId;
  speakerName: string;
  avatar: AvatarId;
  avatarConfig?: AvatarConfiguration | undefined;
  originalText: string;
  detectedLanguage: LanguageCode;
  targetLanguage: LanguageCode;
  translatedText: string;
  timestamp: number;
  /** User-scoped IndexedDB reference to the original microphone recording, when available. */
  originalAudioRef: string | null;
  /** Optional user-scoped local audio reference generated when browser voice playback is unavailable. */
  translatedAudioRef: string | null;
  conversationId?: string;
  source: "live" | "demo";
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  startedAt: number;
  endedAt: number;
  messages: ConversationMessage[];
}
