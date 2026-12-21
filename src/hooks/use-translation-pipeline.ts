import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import type { PipelineStage } from "@/components/TranslationStatus";

import {
  getLanguage,
  type LanguageCode,
} from "@/lib/languages";

import { translateSpeech } from "@/lib/translation.functions";
import { transcribeRecording } from "@/lib/transcription.functions";
import { mockTranslate } from "@/lib/mock-translation";

import {
  isSpeechRecognitionSupported,
  acquireMicrophone,
  speak,
  fetchTranslatedAudio,
  startRecognition,
  stopSpeech,
} from "@/lib/speech";

import {
  saveAudioRecording,
  deleteAudioRecording,
  startMicrophoneRecording,
  type MicrophoneRecording,
} from "@/lib/audio-storage";

import { useAppState } from "@/lib/app-state";
import { showUndoToast } from "@/lib/undo-toast";

import type {
  AvatarState,
  AvatarVoice,
  ConversationMessage,
  PanelId,
} from "@/lib/types";

/* ==================================================
   TRANSLATION RESULT
================================================== */

export interface PanelResult {
  messageId: string;
  original: string;
  detected: LanguageCode;
  translated: string;
  originalAudioRef: string | null;
  target: LanguageCode;
  voice: AvatarVoice;
}

interface TranslationAttempt {
  text: string;
  target: LanguageCode;
}

/* ==================================================
   SILENT RECORDING DETECTION
================================================== */

const NO_SPEECH_MESSAGE =
  "No speech detected. Please speak into the microphone and try again.";

class NoSpeechDetectedError extends Error {
  constructor() {
    super(NO_SPEECH_MESSAGE);
    this.name = "NoSpeechDetectedError";
  }
}

async function isSilentRecording(
  audio: Blob
): Promise<boolean> {
  if (audio.size === 0) {
    return true;
  }

  let audioContext: AudioContext | null = null;

  try {
    audioContext = new AudioContext();

    const arrayBuffer = await audio.arrayBuffer();

    const decodedAudio =
      await audioContext.decodeAudioData(arrayBuffer);

    if (
      decodedAudio.length === 0 ||
      decodedAudio.duration === 0
    ) {
      return true;
    }

    let maximumRms = 0;
    let maximumPeak = 0;

    const windowSize = Math.max(
      1,
      Math.floor(decodedAudio.sampleRate * 0.02)
    );

    for (
      let channel = 0;
      channel < decodedAudio.numberOfChannels;
      channel++
    ) {
      const samples =
        decodedAudio.getChannelData(channel);

      for (
        let start = 0;
        start < samples.length;
        start += windowSize
      ) {
        const end = Math.min(
          start + windowSize,
          samples.length
        );

        let sumSquares = 0;

        for (let i = start; i < end; i++) {
          const sample = samples[i] ?? 0;

          const amplitude = Math.abs(sample);

          maximumPeak = Math.max(
            maximumPeak,
            amplitude
          );

          sumSquares += sample * sample;
        }

        const rms = Math.sqrt(
          sumSquares / (end - start)
        );

        maximumRms = Math.max(
          maximumRms,
          rms
        );
      }
    }

    return (
      maximumRms < 0.003 &&
      maximumPeak < 0.015
    );

  } catch (err) {
    /*
     * Some browsers cannot decode every recording
     * format. Continue with server transcription
     * rather than rejecting a valid recording.
     */

    console.warn(
      "Local silence detection unavailable:",
      err
    );

    return false;

  } finally {
    if (
      audioContext &&
      audioContext.state !== "closed"
    ) {
      await audioContext.close().catch(() => {});
    }
  }
}

/* ==================================================
   TRANSLATION PIPELINE
================================================== */

export function useTranslationPipeline(
  panel: PanelId,
  speakerName: string
) {
  const translate =
    useServerFn(translateSpeech);

  const transcribe =
    useServerFn(transcribeRecording);

  const {
    settings,
    user,
    addMessage,
    getActiveAvatar,
    updateTranslatedAudioRef,
  } = useAppState();

  /* ==================================================
     PIPELINE STATE
  ================================================== */

  const [stage, setStage] =
    useState<PipelineStage>("idle");

  const [interim, setInterim] =
    useState("");

  const [result, setResult] =
    useState<PanelResult | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const [listening, setListening] =
    useState(false);

  /* ==================================================
     PIPELINE REFERENCES
  ================================================== */

  const stopFnRef =
    useRef<(() => void) | null>(null);

  const recordingRef =
    useRef<MicrophoneRecording | null>(null);

  const lastAttempt =
    useRef<TranslationAttempt | null>(null);

  const operationRef =
    useRef(0);

  const mountedRef =
    useRef(true);

  const automaticSpeechActive =
    useRef(false);

  const activeOwnerRef =
    useRef(user?.email);

  activeOwnerRef.current =
    user?.email;

  /* ==================================================
     CHECK ACTIVE OPERATION
  ================================================== */

  const isCurrentOperation = useCallback(
    (
      operation: number,
      owner?: string
    ) => {
      return (
        mountedRef.current &&
        operationRef.current === operation &&
        activeOwnerRef.current === owner
      );
    },
    []
  );

  /* ==================================================
     CANCEL ACTIVE PIPELINE
  ================================================== */

  const cancelActiveOperation = useCallback(() => {
    operationRef.current += 1;

    const stopRecording =
      stopFnRef.current;

    stopFnRef.current = null;

    stopRecording?.();

    const recorder =
      recordingRef.current;

    recordingRef.current = null;

    if (recorder) {
      void recorder.stop().catch((err) => {
        console.error(
          "Unable to stop recording:",
          err
        );
      });
    }

    if (automaticSpeechActive.current) {
      automaticSpeechActive.current = false;

      stopSpeech();
    }

    return operationRef.current;
  }, []);

  /* ==================================================
     CLEANUP ON UNMOUNT
  ================================================== */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      cancelActiveOperation();
    };
  }, [cancelActiveOperation]);

  /* ==================================================
     AVATAR ANIMATION STATE
  ================================================== */

  const avatarState: AvatarState =
    stage === "listening"
      ? "listening"
      : stage === "transcribing" ||
          stage === "detecting"
        ? "processing"
        : stage === "translating" ||
            stage === "synthesizing"
          ? "translating"
          : stage === "playing"
            ? "speaking"
            : "idle";

  /* ==================================================
     RUN TRANSLATION
  ================================================== */

  const runTranslation = useCallback(
    async (
      text: string,
      target: LanguageCode,
      mode: "live" | "demo",
      originalAudio?: Blob | null
    ) => {
      const operation =
        cancelActiveOperation();

      const owner =
        user?.email;

      const isActive = () =>
        isCurrentOperation(
          operation,
          owner
        );

      if (!isActive()) {
        return null;
      }

      text = text.trim();

      if (!text) {
        setListening(false);
        setInterim("");
        setError(null);
        setStage("idle");

        lastAttempt.current = null;

        toast.warning(NO_SPEECH_MESSAGE);

        return null;
      }

      lastAttempt.current = {
        text,
        target,
      };

      setError(null);
      setListening(false);

      /* ---------------- Select active avatar ---------------- */

      const activeAvatar =
        getActiveAvatar(panel);

      const selectedAvatar =
        activeAvatar?.base ??
        (
          panel === "A"
            ? (user?.avatar ?? "girl")
            : "boy"
        );

      /* ---------------- Select avatar voice ---------------- */

      const selectedVoice: AvatarVoice =
        selectedAvatar === "boy"
          ? "male"
          : "female";

      console.log(
        "Avatar voice selected:",
        {
          panel,
          avatar: selectedAvatar,
          voice: selectedVoice,
          targetLanguage: target,
        }
      );

      try {
        /* ---------------- Transcribing ---------------- */

        setStage("transcribing");

        await new Promise(
          (r) => setTimeout(r, 350)
        );

        if (!isActive()) {
          return null;
        }

        /* ---------------- Detect language ---------------- */

        setStage("detecting");

        await new Promise(
          (r) => setTimeout(r, 250)
        );

        if (!isActive()) {
          return null;
        }

        /* ---------------- Translate text ---------------- */

        setStage("translating");

        const data =
          mode === "demo"
            ? await mockTranslate(
                text,
                target
              )
            : await translate({
                data: {
                  text,
                  targetLanguage: target,
                },
              });

        if (!isActive()) {
          return null;
        }

        /* ---------------- Save original recording ---------------- */

        const originalAudioRef =
          originalAudio && owner
            ? await saveAudioRecording(
                owner,
                originalAudio
              )
            : null;

        if (!isActive()) {
          if (
            owner &&
            originalAudioRef
          ) {
            void deleteAudioRecording(
              owner,
              originalAudioRef,
              "original"
            );
          }

          return null;
        }

        const messageId =
          `msg_${Date.now()}_${panel}_${crypto.randomUUID()}`;

        /* ---------------- Store translation result ---------------- */

        const payload: PanelResult = {
          messageId,

          original: text,

          detected:
            data.detectedLanguage,

          translated:
            data.translatedText,

          originalAudioRef,

          target,

          voice: selectedVoice,
        };

        setResult(payload);

        /* ---------------- Save conversation message ---------------- */

        const message: ConversationMessage = {
          id: messageId,

          userId: owner,

          panel,

          speakerName,

          avatar: selectedAvatar,

          avatarConfig: activeAvatar,

          originalText: text,

          detectedLanguage:
            data.detectedLanguage,

          targetLanguage: target,

          translatedText:
            data.translatedText,

          timestamp: Date.now(),

          originalAudioRef,

          translatedAudioRef: null,

          source: mode,
        };

        addMessage(message);

        /* ---------------- Generate translated speech ---------------- */

        setStage("synthesizing");

        await new Promise(
          (r) => setTimeout(r, 300)
        );

        if (!isActive()) {
          return null;
        }

        /* ==================================================
           AUTOMATIC AUDIO PLAYBACK
        ================================================== */

        if (settings.autoPlayTranslation) {
          automaticSpeechActive.current =
            true;

          speak(
            data.translatedText,
            target,
            {
              voice: selectedVoice,

              volume: settings.volume,

              rate: settings.speechRate,

              /* ---------------- Save translated audio ---------------- */

              onAudio: async (blob) => {
                if (!owner) return;

                try {
                  const ref =
                    await saveAudioRecording(
                      owner,
                      blob,
                      "translated"
                    );

                  if (ref) {
                    /*
                     * AppState handles pending audio
                     * deletions and prevents permanently
                     * deleted recordings from returning.
                     */

                    updateTranslatedAudioRef(
                      messageId,
                      ref
                    );
                  }

                } catch (err) {
                  console.error(
                    "Unable to save translated audio:",
                    err
                  );
                }
              },

              /* ---------------- Audio playback started ---------------- */

              onStart: () => {
                if (!isActive()) return;

                setStage("playing");
              },

              /* ---------------- Audio playback completed ---------------- */

              onEnd: () => {
                if (!isActive()) return;

                automaticSpeechActive.current =
                  false;

                setStage("done");
              },

              /* ---------------- Audio playback error ---------------- */

              onError: (message2) => {
                if (!isActive()) return;

                automaticSpeechActive.current =
                  false;

                setError(message2);

                setStage("error");

                toast.error(message2);
              },
            }
          );

        } else {

          /* ==================================================
             GENERATE AUDIO WITHOUT AUTOMATIC PLAYBACK
          ================================================== */

          if (
            mode === "live" &&
            owner
          ) {
            try {
              const blob =
                await fetchTranslatedAudio(
                  data.translatedText,
                  target,
                  selectedVoice
                );

              const ref =
                await saveAudioRecording(
                  owner,
                  blob,
                  "translated"
                );

              if (ref) {
                updateTranslatedAudioRef(
                  messageId,
                  ref
                );
              }

            } catch (err) {
              if (isActive()) {
                toast.error(
                  err instanceof Error
                    ? err.message
                    : "Audio generation failed."
                );
              }
            }
          }

          if (isActive()) {
            setStage("done");
          }
        }

        return isActive()
          ? payload
          : null;

      } catch (err) {
        if (!isActive()) {
          return null;
        }

        automaticSpeechActive.current =
          false;

        const message =
          err instanceof Error
            ? err.message
            : "Translation failed. Please try again.";

        setError(message);

        setStage("error");

        toast.error(message);

        return null;
      }
    },

    [
      addMessage,
      cancelActiveOperation,
      getActiveAvatar,
      isCurrentOperation,
      panel,
      settings,
      speakerName,
      translate,
      user?.avatar,
      user?.email,
      updateTranslatedAudioRef,
    ]
  );

  /* ==================================================
     RETRY TRANSLATION
  ================================================== */

  const retry = useCallback(() => {
    const attempt =
      lastAttempt.current;

    if (!attempt) return;

    setResult(null);

    void runTranslation(
      attempt.text,
      attempt.target,
      "live"
    );
  }, [runTranslation]);

  /* ==================================================
     START LISTENING
  ================================================== */

  const startListening = useCallback(
    async (
      target: LanguageCode,
      hintLanguage: LanguageCode
    ) => {
      const operation =
        cancelActiveOperation();

      const owner =
        user?.email;

      const isActive = () =>
        isCurrentOperation(
          operation,
          owner
        );

      setError(null);

      setResult(null);

      setInterim("");

      setListening(false);

      lastAttempt.current = null;

      stopSpeech();

      /* ---------------- Acquire microphone ---------------- */

      let stream: MediaStream | null;

      try {
        stream =
          await acquireMicrophone();

      } catch (err) {
        if (!isActive()) return;

        const message =
          err instanceof Error
            ? err.message
            : "Unable to access the microphone.";

        setError(message);

        setStage("error");

        toast.error(message);

        return;
      }

      if (!isActive()) {
        stream?.getTracks().forEach(
          (track) => track.stop()
        );

        return;
      }

      if (!stream) {
        const message =
          "Microphone access is required for voice translation.";

        setError(message);

        setStage("error");

        toast.error(message);

        return;
      }

      /* ---------------- Start recording ---------------- */

      const recorder =
        startMicrophoneRecording(stream);

      recordingRef.current =
        recorder;

      if (!recorder) {
        stream.getTracks().forEach(
          (track) => track.stop()
        );

        setListening(false);

        setStage("error");

        setError(
          "Audio recording is unavailable."
        );

        return;
      }

      setStage("listening");

      setListening(true);

      /* ==================================================
         FINISH RECORDING
      ================================================== */

      const finish = async (
        browserText?: string
      ) => {
        if (
          recordingRef.current === recorder
        ) {
          recordingRef.current = null;
        }

        if (isActive()) {
          stopFnRef.current = null;

          setListening(false);
        }

        try {
          const audio =
            await recorder.stop();

          if (!isActive()) {
            return;
          }

          setStage("transcribing");

          let text =
            browserText?.trim();

          /* ==================================================
             SERVER TRANSCRIPTION FALLBACK
          ================================================== */

          if (!text) {

            /* ---------------- Check empty recording ---------------- */

            if (!audio || audio.size === 0) {
              throw new NoSpeechDetectedError();
            }

            /* ---------------- Validate recording size ---------------- */

            if (audio.size > 2_000_000) {
              throw new Error(
                "Recording is too large. Try a shorter sentence."
              );
            }

            /* ---------------- Validate recording format ---------------- */

            const mime =
              audio.type.split(";")[0];

            if (
              mime !== "audio/webm" &&
              mime !== "audio/ogg" &&
              mime !== "audio/mp4" &&
              mime !== "audio/wav"
            ) {
              throw new Error(
                "Unsupported recording format."
              );
            }

            /* ==================================================
               DETECT SILENT AUDIO BEFORE API REQUEST
            ================================================== */

            const silent =
              await isSilentRecording(audio);

            if (!isActive()) {
              return;
            }

            if (silent) {
              throw new NoSpeechDetectedError();
            }

            /* ---------------- Convert recording ---------------- */

            const bytes =
              new Uint8Array(
                await audio.arrayBuffer()
              );

            if (!isActive()) {
              return;
            }

            let binary = "";

            for (
              let i = 0;
              i < bytes.length;
              i += 8192
            ) {
              binary += String.fromCharCode(
                ...bytes.subarray(
                  i,
                  i + 8192
                )
              );
            }

            /* ---------------- Request server transcription ---------------- */

            text = await transcribe({
              data: {
                audio: btoa(binary),

                mime,

                language: hintLanguage,
              },
            });
          }

          if (!isActive()) {
            return;
          }

          /* ---------------- Check transcription result ---------------- */

          if (!text?.trim()) {
            throw new NoSpeechDetectedError();
          }

          text = text.trim();

          setInterim(text);

          await runTranslation(
            text,
            target,
            "live",
            audio
          );

        } catch (err) {
          if (!isActive()) {
            return;
          }

          const message =
            err instanceof Error
              ? err.message
              : "Speech recognition failed.";

          /* ==================================================
             HANDLE NO SPEECH GRACEFULLY
          ================================================== */

          const noSpeechDetected =
            err instanceof NoSpeechDetectedError ||
            /no speech|no audio was recorded|no spoken words|empty transcription/i.test(
              message
            );

          if (noSpeechDetected) {
            setListening(false);

            setInterim("");

            setResult(null);

            setError(null);

            setStage("idle");

            lastAttempt.current = null;

            toast.warning(NO_SPEECH_MESSAGE, {
              duration: 4500,
            });

            return;
          }

          /* ---------------- Handle genuine recognition errors ---------------- */

          console.error(
            "Speech recognition failed:",
            err
          );

          setListening(false);

          setError(message);

          setStage("error");

          toast.error(message);
        }
      };

      /* ---------------- Recognition state ---------------- */

      let finished = false;

      let timer:
        ReturnType<typeof setTimeout> | undefined;

      let stopTimer:
        ReturnType<typeof setTimeout> | undefined;

      /* ---------------- Complete recognition ---------------- */

      const complete = (
        text?: string
      ) => {
        if (finished) return;

        finished = true;

        if (timer) {
          clearTimeout(timer);
        }

        if (stopTimer) {
          clearTimeout(stopTimer);
        }

        void finish(text);
      };

      let finalText = "";

      /* ==================================================
         BROWSER SPEECH RECOGNITION
      ================================================== */

      const browserStop =
        getLanguage(hintLanguage)
          .speechRecognitionAvailable &&
        isSpeechRecognitionSupported()

          ? startRecognition(
              getLanguage(hintLanguage).locale,

              {
                onInterim: (text) => {
                  if (!isActive()) return;

                  setInterim(text);
                },

                onFinal: (text) => {
                  if (!isActive()) return;

                  finalText = text;
                },

                onError: () => {
                  /*
                   * Recorded audio is checked for
                   * silence before server transcription.
                   */
                },

                onEnd: () => {
                  complete(finalText);
                },
              }
            )

          : null;

      /* ---------------- Stop recognition callback ---------------- */

      stopFnRef.current = () => {
        if (finished) return;

        /*
         * If the operation was cancelled, finish
         * recording without starting a translation.
         */

        if (!isActive()) {
          complete();

          browserStop?.();

          return;
        }

        if (browserStop) {
          browserStop();

          if (!finished) {
            stopTimer = setTimeout(
              () => complete(finalText),
              1500
            );
          }

        } else {
          complete();
        }
      };

      /* ---------------- Maximum recording duration ---------------- */

      if (!finished) {
        timer = setTimeout(
          () => {
            browserStop?.();

            complete(finalText);
          },

          30000
        );
      }
    },

    [
      cancelActiveOperation,
      isCurrentOperation,
      runTranslation,
      transcribe,
      user?.email,
    ]
  );

  /* ==================================================
     STOP LISTENING
  ================================================== */

  const stopListening = useCallback(
    () => {
      stopFnRef.current?.();

      stopFnRef.current = null;

      setListening(false);
    },

    []
  );

  /* ==================================================
     DEMO TRANSLATION
  ================================================== */

  const runDemoTurn = useCallback(
    async (
      spoken: string,
      target: LanguageCode
    ) => {
      const operation =
        cancelActiveOperation();

      const owner =
        user?.email;

      const isActive = () =>
        isCurrentOperation(
          operation,
          owner
        );

      setResult(null);

      setError(null);

      setInterim("");

      setListening(false);

      lastAttempt.current = null;

      setStage("listening");

      const chars =
        spoken.split("");

      for (
        let i = 0;
        i < chars.length;
        i += 2
      ) {
        if (!isActive()) {
          return null;
        }

        setInterim(
          chars
            .slice(0, i + 2)
            .join("")
        );

        await new Promise(
          (r) => setTimeout(r, 45)
        );
      }

      if (!isActive()) {
        return null;
      }

      setInterim(spoken);

      await new Promise(
        (r) => setTimeout(r, 250)
      );

      if (!isActive()) {
        return null;
      }

      return runTranslation(
        spoken,
        target,
        "demo"
      );
    },

    [
      cancelActiveOperation,
      isCurrentOperation,
      runTranslation,
      user?.email,
    ]
  );

  /* ==================================================
     RESET PIPELINE
  ================================================== */

  const reset = useCallback(
    () => {
      cancelActiveOperation();

      setStage("idle");

      setInterim("");

      setResult(null);

      setError(null);

      setListening(false);

      lastAttempt.current = null;
    },

    [cancelActiveOperation]
  );

  /* ==================================================
     CLEAR TRANSLATION WITH UNDO

     1. Capture the current translation.
     2. Clear the selected panel immediately.
     3. Show the Undo notification for eight seconds.
     4. Restore the translation when Undo is clicked.
     5. Never overwrite a newer translation.
     6. Keep Conversation and History unchanged.
  ================================================== */

  const clearWithUndo = useCallback(
    () => {
      if (
        !result &&
        !interim &&
        !error
      ) {
        reset();

        return;
      }

      /* ---------------- Capture translation snapshot ---------------- */

      const previousResult =
        result
          ? { ...result }
          : null;

      const previousInterim =
        interim;

      const previousError =
        error;

      const previousAttempt =
        lastAttempt.current
          ? { ...lastAttempt.current }
          : null;

      const owner =
        user?.email;

      /*
       * Invalidate pending recognition, translation
       * and automatic playback callbacks.
       */

      const clearOperation =
        cancelActiveOperation();

      /* ---------------- Clear selected panel ---------------- */

      setStage("idle");

      setInterim("");

      setResult(null);

      setError(null);

      setListening(false);

      lastAttempt.current = null;

      /* ---------------- Display Undo notification ---------------- */

      showUndoToast({
        message:
          "Translation cleared.",

        onUndo: () => {
          /*
           * Do not restore a translation into
           * an unmounted panel or another account.
           */

          if (
            !mountedRef.current ||
            activeOwnerRef.current !== owner
          ) {
            throw new Error(
              "The original translation panel is no longer available."
            );
          }

          /*
           * Prevent an older Undo notification
           * from overwriting a newer translation.
           */

          if (
            operationRef.current !== clearOperation
          ) {
            throw new Error(
              "A newer translation has already been started."
            );
          }

          operationRef.current += 1;

          /* ---------------- Restore previous translation ---------------- */

          setResult(previousResult);

          setInterim(previousInterim);

          setError(previousError);

          setListening(false);

          lastAttempt.current =
            previousAttempt;

          /*
           * Restore a stable stage instead of
           * automatically restarting the microphone
           * or playing audio again.
           */

          setStage(
            previousResult
              ? "done"
              : previousError
                ? "error"
                : "idle"
          );
        },

        onCommit: () => {
          /*
           * The panel remains cleared after
           * the Undo countdown expires.
           *
           * Do not delete saved Conversation
           * or History recordings here.
           */
        },
      });
    },

    [
      result,
      interim,
      error,
      user?.email,
      reset,
      cancelActiveOperation,
    ]
  );

  /* ==================================================
     RETURN PIPELINE CONTROLS
  ================================================== */

  return {
    stage,

    avatarState,

    interim,

    result,

    error,

    listening,

    startListening,

    stopListening,

    runDemoTurn,

    retry,

    reset,

    clearWithUndo,

    setStage,
  };
}