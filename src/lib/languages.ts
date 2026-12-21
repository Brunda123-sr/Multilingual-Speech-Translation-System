/** Central language registry shared by selectors, detection, translation, STT, and TTS. */
export const LANGUAGE_CODES = [
  "en", "hi", "bn", "te", "mr", "ta", "gu", "kn", "ml", "or", "pa", "as", "ur", "sa",
  "sd", "kok", "ne", "ks", "mai", "mni", "brx", "doi", "sat", "bho", "raj", "tcy",
] as const;

export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export interface LanguageDef {
  code: LanguageCode;
  name: string;
  nativeName: string;
  displayLabel: string;
  /** BCP-47 hint passed to browser speech services when available. */
  locale: string;
  sample: string;
  speechRecognitionAvailable: boolean;
  translationAvailable: boolean;
  textToSpeechAvailable: boolean;
}

type LanguageSeed = Omit<LanguageDef, "displayLabel" | "translationAvailable">;
const defineLanguage = (language: LanguageSeed): LanguageDef => ({
  ...language,
  displayLabel: `${language.name} · ${language.nativeName}`,
  translationAvailable: true,
});

/** Translation uses the connected server-side AI service. Speech flags indicate configured browser locale paths, not
 * guaranteed recognition/voice availability; browser, device, and installed-service support still varies.
 */
export const LANGUAGES: readonly LanguageDef[] = [
  defineLanguage({ code: "en", name: "English", nativeName: "English", locale: "en-US", sample: "How are you?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "hi", name: "Hindi", nativeName: "हिन्दी", locale: "hi-IN", sample: "आप कैसे हैं?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "bn", name: "Bengali", nativeName: "বাংলা", locale: "bn-IN", sample: "আপনি কেমন আছেন?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "te", name: "Telugu", nativeName: "తెలుగు", locale: "te-IN", sample: "మీరు ఎలా ఉన్నారు?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "mr", name: "Marathi", nativeName: "मराठी", locale: "mr-IN", sample: "तुम्ही कसे आहात?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "ta", name: "Tamil", nativeName: "தமிழ்", locale: "ta-IN", sample: "நீங்கள் எப்படி இருக்கிறீர்கள்?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", locale: "gu-IN", sample: "તમે કેમ છો?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", locale: "kn-IN", sample: "ನೀವು ಹೇಗಿದ್ದೀರಿ?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "ml", name: "Malayalam", nativeName: "മലയാളം", locale: "ml-IN", sample: "സുഖമാണോ?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", locale: "or-IN", sample: "ଆପଣ କେମିତି ଅଛନ୍ତି?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", locale: "pa-IN", sample: "ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "as", name: "Assamese", nativeName: "অসমীয়া", locale: "as-IN", sample: "আপুনি কেনে আছে?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "ur", name: "Urdu", nativeName: "اردو", locale: "ur-IN", sample: "آپ کیسے ہیں؟", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्", locale: "sa-IN", sample: "भवान् कथमस्ति?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "sd", name: "Sindhi", nativeName: "سنڌي", locale: "sd-IN", sample: "توهان ڪيئن آهيو؟", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "kok", name: "Konkani", nativeName: "कोंकणी", locale: "kok-IN", sample: "तूं कसो आसा?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "ne", name: "Nepali", nativeName: "नेपाली", locale: "ne-NP", sample: "तपाईंलाई कस्तो छ?", speechRecognitionAvailable: true, textToSpeechAvailable: true }),
  defineLanguage({ code: "ks", name: "Kashmiri", nativeName: "کٲشُر", locale: "ks-IN", sample: "تُہۍ کِتھ کٔنۍ چھِو؟", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "mai", name: "Maithili", nativeName: "मैथिली", locale: "mai-IN", sample: "अहाँ केहन छी?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "mni", name: "Manipuri", nativeName: "মৈতৈলোন্", locale: "mni-IN", sample: "অদোম করম লৈবগে?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "brx", name: "Bodo", nativeName: "बड़ो", locale: "brx-IN", sample: "नों माबोरै दं?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "doi", name: "Dogri", nativeName: "डोगरी", locale: "doi-IN", sample: "तुस केह् चाल्ली ओ?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", locale: "sat-IN", sample: "ᱪᱮᱫ ᱞᱮᱠᱟ ᱢᱮᱱᱟᱢᱟ?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "bho", name: "Bhojpuri", nativeName: "भोजपुरी", locale: "bho-IN", sample: "रउआ कइसन बानी?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "raj", name: "Rajasthani", nativeName: "राजस्थानी", locale: "raj-IN", sample: "थां कियां हो?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
  defineLanguage({ code: "tcy", name: "Tulu", nativeName: "ತುಳು", locale: "tcy-IN", sample: "ಈರ್ ಎಂಚ ಉಲ್ಲರ್?", speechRecognitionAvailable: false, textToSpeechAvailable: false }),
];

const FALLBACK_LANGUAGE = LANGUAGES[0];

export const isLanguageCode = (code: string): code is LanguageCode =>
  LANGUAGE_CODES.some((supportedCode) => supportedCode === code);

export const getLanguage = (code: string): LanguageDef => {
  const language = LANGUAGES.find((item) => item.code === code);
  if (language) return language;
  if (FALLBACK_LANGUAGE) return FALLBACK_LANGUAGE;
  throw new Error("Language registry is empty.");
};

export const languageName = (code: string) => getLanguage(code).name;