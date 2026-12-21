import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LANGUAGE_CODES, getLanguage } from "@/lib/languages";

/* ==================================================
   INPUT VALIDATION
================================================== */

const SpeechInput = z.object({
  text: z.string().trim().min(1).max(2000),
  language: z.enum(LANGUAGE_CODES),
  voice: z.enum(["male", "female", "neutral"])
    .default("neutral"),
});

type VoiceGender = "male" | "female" | "neutral";

type AudioResult = {
  buffer: ArrayBuffer;
  contentType: string;
};

type CachedAudio = AudioResult & {
  expiresAt: number;
};

/* ==================================================
   AUDIO CACHE
================================================== */

const audioCache = new Map<string, CachedAudio>();

const pendingRequests = new Map<
  string,
  Promise<AudioResult>
>();

const CACHE_DURATION = 60 * 60 * 1000;
const MAX_CACHE_ITEMS = 100;
const MAX_CACHE_BYTES = 32 * 1024 * 1024;

let cachedBytes = 0;

const cooldowns = new Map<string, number>();

class SpeechError extends Error {
  status: number;
  retryAfter: number;

  constructor(
    message: string,
    status = 503,
    retryAfter = 0
  ) {
    super(message);

    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/* ---------------- Remove cached audio ---------------- */

function removeCachedAudio(key: string) {
  const existing = audioCache.get(key);

  if (existing) {
    cachedBytes -= existing.buffer.byteLength;
    audioCache.delete(key);
  }
}

/* ---------------- Get cached audio ---------------- */

function getCachedAudio(key: string) {
  const cached = audioCache.get(key);

  if (!cached) return null;

  if (cached.expiresAt <= Date.now()) {
    removeCachedAudio(key);
    return null;
  }

  return cached;
}

/* ---------------- Save cached audio ---------------- */

function saveCachedAudio(
  key: string,
  result: AudioResult
) {
  if (result.buffer.byteLength > MAX_CACHE_BYTES) {
    return;
  }

  removeCachedAudio(key);

  while (
    audioCache.size >= MAX_CACHE_ITEMS ||
    cachedBytes + result.buffer.byteLength >
      MAX_CACHE_BYTES
  ) {
    const oldestKey =
      audioCache.keys().next().value;

    if (oldestKey === undefined) break;

    removeCachedAudio(oldestKey);
  }

  audioCache.set(key, {
    ...result,
    expiresAt: Date.now() + CACHE_DURATION,
  });

  cachedBytes += result.buffer.byteLength;
}

/* ==================================================
   CONVERT PCM AUDIO TO WAV
================================================== */

function pcmToWav(
  pcm: Uint8Array,
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Uint8Array {
  const header = new ArrayBuffer(44);

  const view = new DataView(header);

  const writeString = (
    offset: number,
    value: string
  ) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(
        offset + i,
        value.charCodeAt(i)
      );
    }
  };

  const blockAlign =
    channels * (bitsPerSample / 8);

  const byteRate =
    sampleRate * blockAlign;

  writeString(0, "RIFF");

  view.setUint32(
    4,
    36 + pcm.length,
    true
  );

  writeString(8, "WAVE");
  writeString(12, "fmt ");

  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  writeString(36, "data");

  view.setUint32(
    40,
    pcm.length,
    true
  );

  const wav =
    new Uint8Array(44 + pcm.length);

  wav.set(
    new Uint8Array(header),
    0
  );

  wav.set(pcm, 44);

  return wav;
}

/* ==================================================
   RETURN PLAYABLE AUDIO
================================================== */

function audioResponse(
  result: AudioResult,
  cached = false
) {
  return new Response(
    result.buffer.slice(0),
    {
      status: 200,

      headers: {
        "Content-Type": result.contentType,
        "Cache-Control": "no-store",
        "X-Audio-Cache": cached
          ? "HIT"
          : "MISS",
      },
    }
  );
}

/* ==================================================
   PROVIDER RETRY DELAY
================================================== */

function getRetryDelay(
  errorText: string,
  retryHeader: string | null,
  fallback: number
): number {
  try {
    const parsed = JSON.parse(errorText);

    const details =
      parsed.error?.details ?? [];

    const retryInfo = details.find(
      (detail: {
        retryDelay?: string;
      }) => detail.retryDelay
    );

    if (retryInfo?.retryDelay) {
      const seconds = Number(
        String(retryInfo.retryDelay)
          .replace(/s$/, "")
      );

      if (
        Number.isFinite(seconds) &&
        seconds > 0
      ) {
        return Math.ceil(seconds);
      }
    }
  } catch {
    // Use Retry-After or fallback.
  }

  if (retryHeader) {
    const seconds = Number(retryHeader);

    if (
      Number.isFinite(seconds) &&
      seconds > 0
    ) {
      return Math.ceil(seconds);
    }

    const date = Date.parse(retryHeader);

    if (
      Number.isFinite(date) &&
      date > Date.now()
    ) {
      return Math.ceil(
        (date - Date.now()) / 1000
      );
    }
  }

  return fallback;
}

/* ==================================================
   LANGUAGE-SPECIFIC PRONUNCIATION
================================================== */

const LANGUAGE_ACCENTS: Record<string, string> = {
  en: "Natural Indian English pronunciation and accent.",
  hi: "Natural native Hindi pronunciation used in India.",
  te: "Natural native Telugu pronunciation used in Andhra Pradesh and Telangana.",
  ta: "Natural native Tamil pronunciation used in Tamil Nadu.",
  mr: "Natural native Marathi pronunciation used in Maharashtra.",
  bn: "Natural native Bengali pronunciation used in West Bengal.",
  gu: "Natural native Gujarati pronunciation used in Gujarat.",
  kn: "Natural native Kannada pronunciation used in Karnataka.",
  ml: "Natural native Malayalam pronunciation used in Kerala.",
  or: "Natural native Odia pronunciation used in Odisha.",
  pa: "Natural native Punjabi pronunciation used in Indian Punjab.",
  as: "Natural native Assamese pronunciation used in Assam.",
  ur: "Natural native Urdu pronunciation used in India.",
  sa: "Clear traditional Sanskrit pronunciation.",
  sd: "Natural native Sindhi pronunciation.",
  kok: "Natural native Konkani pronunciation.",
  ne: "Natural native Nepali pronunciation.",
  ks: "Natural native Kashmiri pronunciation.",
  mai: "Natural native Maithili pronunciation.",
  mni: "Natural native Manipuri pronunciation.",
  brx: "Natural native Bodo pronunciation.",
  doi: "Natural native Dogri pronunciation.",
  sat: "Natural native Santali pronunciation.",
  bho: "Natural native Bhojpuri pronunciation.",
  raj: "Natural native Rajasthani pronunciation.",
  tcy: "Natural native Tulu pronunciation.",
};

function createSpeechPrompt(
  text: string,
  language: string,
  gender: VoiceGender
): string {
  const languageName =
    getLanguage(language).name;

  const accent =
    LANGUAGE_ACCENTS[language] ||
    `Natural native ${languageName} pronunciation.`;

  const genderInstruction =
    gender === "male"
      ? "Use a natural adult male voice."
      : gender === "female"
        ? "Use a natural adult female voice."
        : "Use a natural conversational voice.";

  return [
    `Read the supplied text aloud in ${languageName}.`,
    accent,
    genderInstruction,
    "Use authentic pronunciation, rhythm and intonation.",
    "Speak naturally and clearly.",
    "Do not translate or modify the supplied text.",
    "Do not add introductions, explanations or extra words.",
    "Read only the following text:",
    "",
    text,
  ].join("\n");
}

/* ==================================================
   GEMINI TEXT-TO-SPEECH
================================================== */

async function generateAudio(
  text: string,
  language: string,
  apiKey: string,
  apiUrl: string,
  voice: string,
  providerKey: string,
  gender: VoiceGender
): Promise<AudioResult> {

  const prompt = createSpeechPrompt(
    text,
    language,
    gender
  );

  const upstream = await fetch(
    apiUrl,
    {
      method: "POST",

      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        contents: [
          {
            role: "user",

            parts: [
              {
                text: prompt,
              },
            ],
          },
        ],

        generationConfig: {
          responseModalities: ["AUDIO"],

          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice,
              },
            },
          },
        },
      }),

      signal: AbortSignal.timeout(60000),
    }
  );

  if (!upstream.ok) {
    const errorText =
      await upstream.text();

    console.error(
      "Gemini TTS error:",
      upstream.status
    );

    /* Rate limit exceeded */

    if (upstream.status === 429) {
      const retryAfter = getRetryDelay(
        errorText,
        upstream.headers.get("Retry-After"),
        60
      );

      cooldowns.set(
        providerKey,
        Math.max(
          cooldowns.get(providerKey) ?? 0,
          Date.now() + retryAfter * 1000
        )
      );

      throw new SpeechError(
        "Speech generation limit reached. " +
          "Please try again later. " +
          "Previously saved audio can still be played.",
        429,
        retryAfter
      );
    }

    /* Provider temporarily unavailable */

    if (upstream.status === 503) {
      const retryAfter = getRetryDelay(
        errorText,
        upstream.headers.get("Retry-After"),
        30
      );

      cooldowns.set(
        providerKey,
        Math.max(
          cooldowns.get(providerKey) ?? 0,
          Date.now() + retryAfter * 1000
        )
      );

      throw new SpeechError(
        "Speech service is temporarily busy. " +
          "Please try again later.",
        503,
        retryAfter
      );
    }

    /* Invalid API configuration */

    if (
      upstream.status === 400 ||
      upstream.status === 401 ||
      upstream.status === 403
    ) {
      throw new SpeechError(
        "Speech API configuration failed. " +
          "Check the API key and model.",
        502
      );
    }

    throw new SpeechError(
      `Speech provider failed (${upstream.status}).`,
      502
    );
  }

  const result = await upstream.json();

  const audioPart =
    result.candidates?.[0]?.content?.parts?.find(
      (part: {
        inlineData?: {
          data?: string;
          mimeType?: string;
        };
      }) => part.inlineData?.data
    );

  if (!audioPart?.inlineData?.data) {
    throw new SpeechError(
      "No audio was generated.",
      502
    );
  }

  const audio = Uint8Array.from(
    atob(audioPart.inlineData.data),
    (character) => character.charCodeAt(0)
  );

  const mimeType =
    audioPart.inlineData.mimeType || "";

  const isWav =
    audio.length >= 12 &&
    String.fromCharCode(
      ...audio.slice(0, 4)
    ) === "RIFF" &&
    String.fromCharCode(
      ...audio.slice(8, 12)
    ) === "WAVE";

  let output: Uint8Array;

  let contentType: string;

  if (isWav) {
    output = audio;

    contentType = "audio/wav";

  } else if (
    /pcm|audio\/l16/i.test(mimeType) ||
    !mimeType
  ) {
    const rateMatch =
      mimeType.match(/rate=(\d+)/i);

    const sampleRate = rateMatch
      ? Number(rateMatch[1])
      : 24000;

    output = pcmToWav(
      audio,
      sampleRate
    );

    contentType = "audio/wav";

  } else if (
    /audio\/(mpeg|mp3|ogg|wav)/i.test(mimeType)
  ) {
    output = audio;

    contentType = mimeType;

  } else {
    throw new SpeechError(
      "Unsupported speech audio format.",
      502
    );
  }

  return {
    buffer: Uint8Array.from(output).buffer,
    contentType,
  };
}

/* ==================================================
   EDGE TTS - PRIMARY SPEECH PROVIDER
================================================== */

const runFile = promisify(execFile);

/*
 * Supports:
 * - Male avatar voices
 * - Female avatar voices
 * - Language-specific voices
 * - Native regional pronunciation
 * - Automatic voice discovery
 * - Gemini fallback
 */

const EDGE_SCRIPT = `
import asyncio
import sys
import edge_tts

async def main():

    language, text, output, gender = sys.argv[1:5]

    language = language.lower().replace('_', '-')

    aliases = {
        'english': 'en',
        'telugu': 'te',
        'hindi': 'hi',
        'marathi': 'mr',
        'tamil': 'ta',
        'bengali': 'bn',
        'kannada': 'kn',
        'malayalam': 'ml',
        'gujarati': 'gu',
        'punjabi': 'pa',
        'urdu': 'ur',
        'odia': 'or',
        'assamese': 'as',
        'nepali': 'ne',
        'sanskrit': 'sa',
        'sindhi': 'sd',
        'konkani': 'kok',
        'kashmiri': 'ks',
        'maithili': 'mai',
        'manipuri': 'mni',
        'bodo': 'brx',
        'dogri': 'doi',
        'santali': 'sat',
        'bhojpuri': 'bho',
        'rajasthani': 'raj',
        'tulu': 'tcy'
    }

    language = aliases.get(
        language,
        language
    )

    preferred = {

        'en': {
            'male': 'en-IN-PrabhatNeural',
            'female': 'en-IN-NeerjaNeural'
        },

        'te': {
            'male': 'te-IN-MohanNeural',
            'female': 'te-IN-ShrutiNeural'
        },

        'hi': {
            'male': 'hi-IN-MadhurNeural',
            'female': 'hi-IN-SwaraNeural'
        },

        'mr': {
            'male': 'mr-IN-ManoharNeural',
            'female': 'mr-IN-AarohiNeural'
        },

        'ta': {
            'male': 'ta-IN-ValluvarNeural',
            'female': 'ta-IN-PallaviNeural'
        },

        'bn': {
            'male': 'bn-IN-BashkarNeural',
            'female': 'bn-IN-TanishaaNeural'
        },

        'kn': {
            'male': 'kn-IN-GaganNeural',
            'female': 'kn-IN-SapnaNeural'
        },

        'ml': {
            'male': 'ml-IN-MidhunNeural',
            'female': 'ml-IN-SobhanaNeural'
        },

        'gu': {
            'male': 'gu-IN-NiranjanNeural',
            'female': 'gu-IN-DhwaniNeural'
        },

        'ur': {
            'male': 'ur-IN-SalmanNeural',
            'female': 'ur-IN-GulNeural'
        },

        'ne': {
            'male': 'ne-NP-SagarNeural',
            'female': 'ne-NP-HemkalaNeural'
        }
    }

    preferred_locales = {
        'en': 'en-in',
        'hi': 'hi-in',
        'te': 'te-in',
        'ta': 'ta-in',
        'mr': 'mr-in',
        'bn': 'bn-in',
        'gu': 'gu-in',
        'kn': 'kn-in',
        'ml': 'ml-in',
        'or': 'or-in',
        'pa': 'pa-in',
        'as': 'as-in',
        'ur': 'ur-in',
        'sa': 'sa-in',
        'sd': 'sd-in',
        'kok': 'kok-in',
        'ne': 'ne-np',
        'ks': 'ks-in',
        'mai': 'mai-in',
        'mni': 'mni-in',
        'brx': 'brx-in',
        'doi': 'doi-in',
        'sat': 'sat-in',
        'bho': 'bho-in',
        'raj': 'raj-in',
        'tcy': 'tcy-in'
    }

    selected_gender = (
        gender
        if gender in ['male', 'female']
        else 'female'
    )

    preferred_locale = preferred_locales.get(
        language,
        language
    )

    voice = preferred.get(
        language,
        {}
    ).get(selected_gender)

    attempted_voices = set()

    # Try the dedicated native voice first.

    if voice:

        attempted_voices.add(voice)

        try:

            communicate = edge_tts.Communicate(
                text,
                voice
            )

            await communicate.save(output)

            print(
                'Edge TTS language:',
                language
            )

            print(
                'Edge TTS gender:',
                selected_gender
            )

            print(
                'Edge TTS voice:',
                voice
            )

            return

        except Exception as error:

            print(
                'Preferred voice unavailable:',
                voice,
                str(error),
                file=sys.stderr
            )

    # Discover available voices dynamically.

    voices = await edge_tts.list_voices()

    # First priority:
    # Exact native locale and matching gender.

    exact_matches = [
        v for v in voices
        if v['Locale'].lower() == preferred_locale
        and v['Gender'].lower() == selected_gender
    ]

    # Second priority:
    # Same language and gender.

    language_matches = [
        v for v in voices
        if v['Locale'].lower().split('-')[0]
        == language.split('-')[0]
        and v['Gender'].lower() == selected_gender
    ]

    candidates = exact_matches + language_matches

    for candidate in candidates:

        voice = candidate['ShortName']

        if voice in attempted_voices:
            continue

        attempted_voices.add(voice)

        try:

            communicate = edge_tts.Communicate(
                text,
                voice
            )

            await communicate.save(output)

            print(
                'Edge TTS language:',
                language
            )

            print(
                'Edge TTS locale:',
                candidate['Locale']
            )

            print(
                'Edge TTS gender:',
                selected_gender
            )

            print(
                'Edge TTS voice:',
                voice
            )

            return

        except Exception as error:

            print(
                'Voice generation failed:',
                voice,
                str(error),
                file=sys.stderr
            )

    # Never use an unrelated language voice.

    raise RuntimeError(
        'No working native Edge TTS voice for '
        + language
        + ' '
        + selected_gender
    )

asyncio.run(main())
`;

/* ==================================================
   GENERATE EDGE TTS AUDIO
================================================== */

async function generateEdgeAudio(
  text: string,
  language: string,
  gender: VoiceGender
): Promise<AudioResult> {

  const directory = await mkdtemp(
    join(
      tmpdir(),
      "translator-tts-"
    )
  );

  const output = join(
    directory,
    "speech.mp3"
  );

  try {

    const python =
      process.env["EDGE_PYTHON"] ||
      (
        process.platform === "win32"
          ? "py"
          : "python3"
      );

    const result = await runFile(
      python,

      [
        "-X",
        "utf8",
        "-c",
        EDGE_SCRIPT,
        language,
        text,
        output,
        gender,
      ],

      {
        timeout: 45000,
        windowsHide: true,
        maxBuffer: 1024 * 1024,
      }
    );

    if (result.stdout) {
      console.log(
        result.stdout.trim()
      );
    }

    if (result.stderr) {
      console.warn(
        result.stderr.trim()
      );
    }

    const audio = await readFile(output);

    if (!audio.length) {
      throw new Error(
        "Edge TTS returned empty audio."
      );
    }

    return {
      buffer: Uint8Array.from(audio).buffer,
      contentType: "audio/mpeg",
    };

  } finally {

    await rm(
      directory,
      {
        recursive: true,
        force: true,
      }
    ).catch(() => {});
  }
}

/* ==================================================
   AUTOMATIC FALLBACK TO GEMINI TTS
================================================== */

async function generateWithFallback(
  text: string,
  language: string,
  apiKey: string | undefined,
  apiUrl: string,
  voice: string,
  providerKey: string,
  gender: VoiceGender
): Promise<AudioResult> {

  /* First attempt: Native Edge TTS */

  try {

    const result = await generateEdgeAudio(
      text,
      language,
      gender
    );

    console.log(
      "Edge TTS success:",
      language,
      gender
    );

    return result;

  } catch (error) {

    console.warn(
      "Edge TTS unavailable; trying Gemini TTS",
      error instanceof Error
        ? error.message
        : error
    );
  }

  /* Second attempt: Gemini TTS */

  if (!apiKey) {
    throw new SpeechError(
      "Edge TTS unavailable and Gemini API key is missing.",
      503
    );
  }

  const remaining =
    (cooldowns.get(providerKey) ?? 0) -
    Date.now();

  if (remaining > 0) {

    throw new SpeechError(
      "Speech service is temporarily limited. " +
        "Please try again later.",
      429,
      Math.ceil(remaining / 1000)
    );
  }

  console.log(
    "Using Gemini TTS voice:",
    voice
  );

  console.log(
    "Gemini target language:",
    getLanguage(language).name
  );

  console.log(
    "Gemini pronunciation:",
    LANGUAGE_ACCENTS[language] ||
      getLanguage(language).name
  );

  return generateAudio(
    text,
    language,
    apiKey,
    apiUrl,
    voice,
    providerKey,
    gender
  );
}

/* ==================================================
   TRANSLATED AUDIO API ROUTE
================================================== */

export const Route = createFileRoute(
  "/api/translated-audio"
)({

  server: {

    handlers: {

      POST: async ({ request }) => {

        /* ---------------- Validate origin ---------------- */

        const origin =
          request.headers.get("origin");

        if (
          origin &&
          origin !== new URL(request.url).origin
        ) {

          return Response.json(
            {
              message:
                "Speech requests must come from this app.",
            },
            {
              status: 403,
            }
          );
        }

        /* ---------------- Validate request body ---------------- */

        let parsed: z.infer<typeof SpeechInput>;

        try {

          parsed = SpeechInput.parse(
            await request.json()
          );

        } catch {

          return Response.json(
            {
              message:
                "Enter text, a supported target language and a valid voice.",
            },
            {
              status: 400,
            }
          );
        }

        /* ---------------- Gemini configuration ---------------- */

        const apiKey =
          process.env["TTS_API_KEY"] ||
          process.env["TRANSLATION_API_KEY"];

        const model =
          process.env["TTS_MODEL"] ||
          "gemini-3.8-flash-lite-tts";

        /*
         * Select Gemini voice according
         * to the avatar's gender.
         *
         * Male   = Charon
         * Female = Kore
         */

        const voice =
          parsed.voice === "male"
            ? "Charon"
            : parsed.voice === "female"
              ? "Kore"
              : process.env["TTS_VOICE"] || "Kore";

        const apiUrl =
          process.env["TTS_API_URL"] ||
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

        const providerKey = JSON.stringify([
          apiUrl,
          model,
        ]);

        /*
         * Separate audio cache entries for
         * different languages and genders.
         */

        const cacheKey = JSON.stringify([
          "native-language-edge-first-v3",
          providerKey,
          voice,
          parsed.voice,
          parsed.language,
          parsed.text,
        ]);

        console.log(
          "========================================"
        );

        console.log(
          "New speech request"
        );

        console.log(
          "Target language:",
          getLanguage(parsed.language).name
        );

        console.log(
          "Language code:",
          parsed.language
        );

        console.log(
          "Avatar voice:",
          parsed.voice
        );

        console.log(
          "========================================"
        );

        try {

          /* 1. Play previously generated audio */

          const cached =
            getCachedAudio(cacheKey);

          if (cached) {

            console.log(
              "TTS cache HIT:",
              parsed.language,
              parsed.voice
            );

            return audioResponse(
              cached,
              true
            );
          }

          /* 2. Reuse ongoing identical request */

          const pending =
            pendingRequests.get(cacheKey);

          if (pending) {

            console.log(
              "Reusing pending TTS request"
            );

            const result = await pending;

            return audioResponse(
              result,
              true
            );
          }

          /* 3. Generate native language speech */

          console.log(
            "TTS cache MISS:",
            parsed.language,
            parsed.voice
          );

          const generation =
            generateWithFallback(
              parsed.text,
              parsed.language,
              apiKey,
              apiUrl,
              voice,
              providerKey,
              parsed.voice
            ).then((result) => {

              saveCachedAudio(
                cacheKey,
                result
              );

              console.log(
                "Generated speech saved to cache:",
                parsed.language,
                parsed.voice
              );

              return result;
            });

          /* 4. Prevent duplicate requests */

          pendingRequests.set(
            cacheKey,
            generation
          );

          try {

            const result =
              await generation;

            return audioResponse(result);

          } finally {

            pendingRequests.delete(
              cacheKey
            );
          }

        } catch (error) {

          /* Handle known speech errors */

          if (error instanceof SpeechError) {

            const headers =
              new Headers();

            if (error.retryAfter > 0) {

              headers.set(
                "Retry-After",
                String(error.retryAfter)
              );
            }

            return Response.json(
              {
                message: error.message,
                retryAfter: error.retryAfter,
              },
              {
                status: error.status,
                headers,
              }
            );
          }

          /* Handle unexpected errors */

          console.error(
            "Speech generation error:",
            error
          );

          return Response.json(
            {
              message:
                "Speech generation failed. Please try again later.",
            },
            {
              status: 503,
            }
          );
        }
      },
    },
  },
});