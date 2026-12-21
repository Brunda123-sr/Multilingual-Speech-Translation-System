import { getLanguage, type LanguageCode } from "./languages";
import type { AvatarVoice } from "./types";

/* ---------------- Speech recognition ---------------- */

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

export const getRecognitionCtor = (): (new () => SpeechRecognitionLike) | null => {
  if (typeof window === "undefined") return null;

  const w = window as any;

  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

export const isSpeechRecognitionSupported = () =>
  getRecognitionCtor() !== null;

export interface RecognitionHandlers {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}

/** Starts recognition; returns a stop function. */

export const startRecognition = (
  locale: string,
  handlers: RecognitionHandlers,
): (() => void) | null => {
  const Ctor = getRecognitionCtor();

  if (!Ctor) {
    handlers.onError(
      "Speech recognition is not supported in this browser."
    );

    return null;
  }

  const recognition = new Ctor();

  recognition.lang = locale;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalText = "";

  recognition.onresult = (event: any) => {
    let interim = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {
      const result = event.results[i];

      if (result.isFinal) {
        finalText += result[0].transcript;
      } else {
        interim += result[0].transcript;
      }
    }

    if (interim) {
      handlers.onInterim(interim);
    }
  };

  recognition.onerror = (event: any) => {
    const code = event?.error;

    if (
      code === "not-allowed" ||
      code === "service-not-allowed"
    ) {
      handlers.onError(
        "Microphone access is required for voice translation."
      );
    } else if (code === "no-speech") {
      handlers.onError(
        "I couldn't hear anything. Please try again."
      );
    } else if (code === "aborted") {
      // User stopped recognition.
    } else {
      handlers.onError(
        "Speech recognition failed. Please try again."
      );
    }
  };

  recognition.onend = () => {
    if (finalText.trim()) {
      handlers.onFinal(finalText.trim());
    }

    handlers.onEnd();
  };

  try {
    recognition.start();
  } catch {
    handlers.onError(
      "Speech recognition failed. Please try again."
    );

    return null;
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      /* ignore */
    }
  };
};

/* ---------------- Microphone access ---------------- */

export const requestMicrophone = async (): Promise<boolean> => {
  const stream = await acquireMicrophone();

  if (!stream) return false;

  stream.getTracks().forEach((track) => track.stop());

  return true;
};

export const acquireMicrophone = async (): Promise<MediaStream | null> => {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
    });
  } catch {
    return null;
  }
};

/* ---------------- Speech synthesis ---------------- */

export const isSpeechSynthesisSupported = () =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window;

/* ---------------- Voice configuration ---------------- */

export interface SpeakOptions {
  voice?: AvatarVoice;
  volume?: number;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
  onVoiceUnavailable?: () => void;
  onAudio?: (blob: Blob) => void | Promise<void>;
}

/* ---------------- Browser voice selection ---------------- */

function findVoice(
  language: LanguageCode,
  locale: string
) {
  const voices = window.speechSynthesis.getVoices();

  const requestedLocale = locale.toLowerCase();

  return (
    voices.find(
      (voice) =>
        voice.lang?.toLowerCase() === requestedLocale
    ) ??
    voices.find(
      (voice) =>
        voice.lang?.toLowerCase().startsWith(`${language}-`)
    ) ??
    voices.find(
      (voice) =>
        voice.lang?.toLowerCase() === language
    )
  );
}

function waitForVoice(
  language: LanguageCode,
  locale: string
): Promise<SpeechSynthesisVoice | null> {
  const synthesis = window.speechSynthesis;

  const existing = findVoice(language, locale);

  if (existing) {
    return Promise.resolve(existing);
  }

  if (synthesis.getVoices().length > 0) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;

      settled = true;

      window.clearTimeout(timeout);

      synthesis.removeEventListener(
        "voiceschanged",
        onVoicesChanged
      );

      resolve(findVoice(language, locale) ?? null);
    };

    const onVoicesChanged = () => {
      if (findVoice(language, locale)) {
        finish();
      }
    };

    const timeout = window.setTimeout(finish, 1200);

    synthesis.addEventListener(
      "voiceschanged",
      onVoicesChanged
    );
  });
}

/* ---------------- Audio playback state ---------------- */

let remoteAudio: HTMLAudioElement | null = null;

let remoteUrl: string | null = null;

let generation = 0;

/* ---------------- Translated audio cache ---------------- */

// Stores generated audio for repeated playback.

const translatedAudioCache = new Map<string, Blob>();

// Prevents multiple API requests for the same audio.

const pendingAudioRequests = new Map<
  string,
  Promise<Blob>
>();

const MAX_CACHED_AUDIO = 100;

/* ---------------- Fetch translated audio ---------------- */

export async function fetchTranslatedAudio(
  text: string,
  language: LanguageCode,
  voice: AvatarVoice = "neutral"
): Promise<Blob> {

  // Maintain separate cache entries for male,
  // female and neutral voices.

  const cacheKey = JSON.stringify([
    language,
    voice,
    text.trim(),
  ]);

  // Reuse previously generated audio.

  const cachedAudio = translatedAudioCache.get(cacheKey);

  if (cachedAudio) {
    console.log("Playing cached translated audio.");

    return cachedAudio;
  }

  // Reuse an existing request if audio is being generated.

  const pendingRequest =
    pendingAudioRequests.get(cacheKey);

  if (pendingRequest) {
    console.log("Reusing pending audio request.");

    return pendingRequest;
  }

  const request = (async () => {
    const response = await fetch(
      "/api/translated-audio",
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        // Send selected avatar voice to backend.

        body: JSON.stringify({
          text,
          language,
          voice,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json().catch(() => null);

      throw new Error(
        error?.message ??
          `Speech service failed (${response.status}).`
      );
    }

    const blob = await response.blob();

    if (
      !blob.size ||
      !blob.type.startsWith("audio/")
    ) {
      throw new Error(
        "Speech service did not return playable audio."
      );
    }

    // Remove the oldest entry when cache is full.

    if (
      translatedAudioCache.size >= MAX_CACHED_AUDIO
    ) {
      const oldestKey =
        translatedAudioCache.keys().next().value;

      if (oldestKey !== undefined) {
        translatedAudioCache.delete(oldestKey);
      }
    }

    // Save audio for future Play and Replay actions.

    translatedAudioCache.set(cacheKey, blob);

    console.log(
      "New translated audio generated and cached."
    );

    return blob;
  })();

  pendingAudioRequests.set(cacheKey, request);

  try {
    return await request;
  } finally {
    pendingAudioRequests.delete(cacheKey);
  }
}

/* ---------------- Remote audio playback ---------------- */

async function playRemote(
  text: string,
  language: LanguageCode,
  options: SpeakOptions,
  token: number
) {
  try {

    // Generate audio using the selected avatar voice.

    const blob = await fetchTranslatedAudio(
      text,
      language,
      options.voice
    );

    if (token !== generation) return;

    await options.onAudio?.(blob);

    if (token !== generation) return;

    remoteUrl = URL.createObjectURL(blob);

    const audio = new Audio(remoteUrl);

    remoteAudio = audio;

    audio.volume = options.volume ?? 1;

    audio.playbackRate = options.rate ?? 1;

    audio.onplaying = () => {
      options.onStart?.();
    };

    audio.onended = () => {
      stopSpeech();

      options.onEnd?.();
    };

    audio.onerror = () => {
      stopSpeech();

      options.onError?.(
        "Generated audio could not be decoded."
      );
    };

    await audio.play();

  } catch (error) {

    if (token !== generation) return;

    stopSpeech();

    options.onError?.(
      error instanceof Error
        ? error.message
        : "Speech generation failed."
    );
  }
}

/* ---------------- Speak translated text ---------------- */

export const speak = (
  text: string,
  language: LanguageCode,
  options: SpeakOptions = {}
) => {
  stopSpeech();

  const token = generation;

  const languageConfig = getLanguage(language);

  /*
   * Browser voices do not expose reliable gender metadata.
   *
   * When a male or female avatar voice is explicitly selected,
   * use the server speech provider.
   */

  if (
    options.voice === "male" ||
    options.voice === "female"
  ) {
    void playRemote(
      text,
      language,
      options,
      token
    );

    return;
  }

  // Use remote audio if browser synthesis is unavailable.

  if (!isSpeechSynthesisSupported()) {
    void playRemote(
      text,
      language,
      options,
      token
    );

    return;
  }

  // Browser speech synthesis for neutral/default voice.

  void (async () => {
    const synthesis = window.speechSynthesis;

    const voice = await waitForVoice(
      language,
      languageConfig.locale
    );

    if (token !== generation) return;

    if (!voice) {
      if (options.onVoiceUnavailable) {
        options.onVoiceUnavailable();
      } else {
        void playRemote(
          text,
          language,
          options,
          token
        );
      }

      return;
    }

    synthesis.cancel();

    const utterance =
      new SpeechSynthesisUtterance(text);

    utterance.lang =
      voice.lang || languageConfig.locale;

    utterance.voice = voice;

    utterance.volume = options.volume ?? 1;

    utterance.rate = options.rate ?? 1;

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onend = () => {
      options.onEnd?.();
    };

    utterance.onerror = () => {
      if (token === generation) {
        void playRemote(
          text,
          language,
          options,
          token
        );
      }
    };

    try {
      synthesis.speak(utterance);
    } catch {
      options.onError?.(
        "Unable to start speech playback in this browser."
      );
    }
  })();
};

/* ---------------- Pause speech ---------------- */

export const pauseSpeech = () => {
  remoteAudio?.pause();

  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.pause();
  }
};

/* ---------------- Resume speech ---------------- */

export const resumeSpeech = () => {
  if (remoteAudio) {
    void remoteAudio.play().catch(() => {});
  }

  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.resume();
  }
};

/* ---------------- Stop speech ---------------- */

export const stopSpeech = () => {
  generation++;

  if (remoteAudio) {
    remoteAudio.onended = null;

    remoteAudio.onerror = null;

    remoteAudio.onplaying = null;

    remoteAudio.pause();

    remoteAudio = null;
  }

  if (remoteUrl) {
    URL.revokeObjectURL(remoteUrl);

    remoteUrl = null;
  }

  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
};