import type { LanguageCode } from "./languages";
import type { TranslateResult } from "./translation.functions";

/**
 * DEMO / MOCK layer — completely separate from the real API layer in
 * `translation.functions.ts`. Used only by Demo Mode so the workflow can be
 * shown without any external credentials. Nothing here is a real translation
 * service.
 */
export interface DemoTurn {
  panel: "A" | "B";
  spoken: string;
  detected: LanguageCode;
  target: LanguageCode;
  translated: string;
}

export const DEMO_SCRIPT: DemoTurn[] = [
  {
    panel: "A",
    spoken: "ఏం చేస్తున్నావు?",
    detected: "te",
    target: "hi",
    translated: "क्या कर रही हो?",
  },
  {
    panel: "B",
    spoken: "मैं पढ़ाई कर रही हूँ।",
    detected: "hi",
    target: "te",
    translated: "నేను చదువుకుంటున్నాను.",
  },
  {
    panel: "A",
    spoken: "చాలా బాగుంది, ఆల్ ది బెస్ట్!",
    detected: "te",
    target: "hi",
    translated: "बहुत अच्छा, शुभकामनाएँ!",
  },
];

export const mockTranslate = async (
  text: string,
  target: LanguageCode,
): Promise<TranslateResult> => {
  await new Promise((r) => setTimeout(r, 700));
  const hit = DEMO_SCRIPT.find((t) => t.spoken === text && t.target === target);
  if (hit) return { detectedLanguage: hit.detected, translatedText: hit.translated };
  return { detectedLanguage: "en", translatedText: `[demo ${target}] ${text}` };
};
