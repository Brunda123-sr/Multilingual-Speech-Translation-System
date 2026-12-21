import { useEffect, useRef, useState } from "react";

import {
  Pause,
  Play,
  RotateCcw,
  Square,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

import {
  pauseSpeech,
  resumeSpeech,
  speak,
  stopSpeech,
} from "@/lib/speech";

import type { LanguageCode } from "@/lib/languages";
import type { AvatarVoice } from "@/lib/types";

import { useAppState } from "@/lib/app-state";
import { toast } from "sonner";

import {
  loadAudioRecording,
  saveAudioRecording,
} from "@/lib/audio-storage";

/* ==================================================
   AUDIO PLAYER
================================================== */

export function AudioPlayer({
  text,
  language,
  voice = "neutral",
  compact = false,
  onStateChange,
  audioRef = null,
  userId,
  label = "translated audio",
  savedRecordingOnly = false,
  messageId,
  remoteFallback = true,
  translatedRecordingOnly = false,
  allowDelete = false,
  audioKind = savedRecordingOnly
    ? "original"
    : "translated",
}: {
  text: string;
  language: LanguageCode;
  voice?: AvatarVoice;
  compact?: boolean;
  onStateChange?: (playing: boolean) => void;
  audioRef?: string | null;
  userId?: string | undefined;
  label?: string;
  savedRecordingOnly?: boolean;
  messageId?: string;
  remoteFallback?: boolean;
  translatedRecordingOnly?: boolean;
  allowDelete?: boolean;
  audioKind?: "original" | "translated";
}) {
  const {
    settings,
    user,
    updateTranslatedAudioRef,
    deleteMessageAudio,
    isAudioDeleted,
  } = useAppState();

  /* ==================================================
     DELETION STATE
  ================================================== */

  const deleted = Boolean(
    messageId &&
      isAudioDeleted(messageId, audioKind)
  );

  const [deleting, setDeleting] =
    useState(false);

  const deletionLock = useRef(false);

  /* ==================================================
     PLAYBACK STATE
  ================================================== */

  const [playing, setPlaying] =
    useState(false);

  const [paused, setPaused] =
    useState(false);

  const [audioUrl, setAudioUrl] =
    useState<string | null>(null);

  const [audioProgress, setAudioProgress] =
    useState(0);

  const [audioLoadState, setAudioLoadState] =
    useState<
      "idle" |
      "loading" |
      "ready" |
      "missing"
    >("idle");

  const audioRefElement =
    useRef<HTMLAudioElement | null>(null);

  const playbackGeneration = useRef(0);

  const generatedSpeechActive = useRef(false);

  const mountedRef = useRef(true);

  const onStateChangeRef =
    useRef(onStateChange);

  onStateChangeRef.current =
    onStateChange;

  const hasSavedAudio = Boolean(
    audioRef && userId && !deleted
  );

  /* ==================================================
     LOAD SAVED AUDIO

     Reloads automatically when Undo restores
     the original or translated audio reference.
  ================================================== */

  useEffect(() => {
    let cancelled = false;

    let createdUrl: string | null = null;

    setAudioUrl(null);

    setAudioProgress(0);

    if (!audioRef || !userId || deleted) {
      setAudioLoadState("idle");

      return;
    }

    setAudioLoadState("loading");

    void loadAudioRecording(
      userId,
      audioRef
    )
      .then((blob) => {
        if (cancelled) return;

        if (!blob) {
          setAudioLoadState("missing");

          toast.error(
            `Saved ${label} is unavailable on this device.`
          );

          return;
        }

        createdUrl =
          URL.createObjectURL(blob);

        setAudioUrl(createdUrl);

        setAudioLoadState("ready");
      })
      .catch(() => {
        if (cancelled) return;

        setAudioLoadState("missing");

        toast.error(
          `Unable to load saved ${label}.`
        );
      });

    return () => {
      cancelled = true;

      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [
    audioRef,
    deleted,
    label,
    userId,
  ]);

  /* ==================================================
     STOP PLAYBACK WHEN AUDIO IS DELETED
  ================================================== */

  useEffect(() => {
    if (!deleted) return;

    playbackGeneration.current += 1;

    const element =
      audioRefElement.current;

    if (element) {
      element.pause();

      element.currentTime = 0;
    }

    if (generatedSpeechActive.current) {
      generatedSpeechActive.current = false;

      stopSpeech();
    }

    setPlaying(false);

    setPaused(false);

    setAudioProgress(0);

    onStateChangeRef.current?.(false);
  }, [deleted]);

  /* ==================================================
     CLEANUP ON UNMOUNT
  ================================================== */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      playbackGeneration.current += 1;

      if (generatedSpeechActive.current) {
        generatedSpeechActive.current = false;

        stopSpeech();
      }
    };
  }, []);

  /* ==================================================
     START AUDIO PLAYBACK
  ================================================== */

  const start = () => {
    if (
      deleted ||
      deleting ||
      deletionLock.current
    ) {
      return;
    }

    const generation =
      ++playbackGeneration.current;

    const isCurrentPlayback = () =>
      mountedRef.current &&
      playbackGeneration.current === generation;

    /* ---------------- Play saved recording ---------------- */

    if (hasSavedAudio) {
      if (
        !audioUrl ||
        !audioRefElement.current
      ) {
        toast.error(
          `Saved ${label} is not available for playback.`
        );

        return;
      }

      stopSpeech();

      generatedSpeechActive.current = false;

      const element =
        audioRefElement.current;

      element.currentTime = 0;

      element.volume =
        settings.volume;

      element.playbackRate =
        settings.speechRate;

      setAudioProgress(0);

      void element.play().catch(() => {
        if (!isCurrentPlayback()) return;

        setPlaying(false);

        setPaused(false);

        onStateChange?.(false);

        toast.error(
          `The saved ${label} could not be played in this browser.`
        );
      });

      return;
    }

    /* ---------------- Original recording only ---------------- */

    if (savedRecordingOnly) {
      toast.error(
        `No saved ${label} recording is available.`
      );

      return;
    }

    /* ---------------- Validate translated text ---------------- */

    if (!text.trim()) {
      toast.error(
        "No translated text is available."
      );

      return;
    }

    /* ---------------- Generate translated speech ---------------- */

    console.log(
      "AudioPlayer voice:",
      voice,
      "Language:",
      language
    );

    generatedSpeechActive.current = true;

    speak(
      text,
      language,
      {
        /* Preserve male and female avatar voices */

        voice,

        volume: settings.volume,

        rate: settings.speechRate,

        ...(!remoteFallback
          ? {
              onVoiceUnavailable: () => {
                if (!isCurrentPlayback()) return;

                generatedSpeechActive.current =
                  false;

                setPlaying(false);

                setPaused(false);

                onStateChange?.(false);

                toast.error(
                  "No matching browser voice."
                );
              },
            }
          : {}),

        /* ---------------- Save generated audio ---------------- */

        onAudio: async (blob) => {
          const owner =
            userId ?? user?.email;

          if (!owner || !messageId) {
            return;
          }

          try {
            const ref =
              await saveAudioRecording(
                owner,
                blob,
                "translated"
              );

            if (ref) {
              /*
               * AppState handles pending and committed
               * deletions. Audio generated during the
               * Undo countdown remains recoverable.
               */

              updateTranslatedAudioRef(
                messageId,
                ref
              );
            }
          } catch (error) {
            console.error(
              "Unable to save generated audio:",
              error
            );
          }
        },

        /* ---------------- Playback started ---------------- */

        onStart: () => {
          if (!isCurrentPlayback()) return;

          setPlaying(true);

          setPaused(false);

          onStateChange?.(true);
        },

        /* ---------------- Playback completed ---------------- */

        onEnd: () => {
          if (!isCurrentPlayback()) return;

          generatedSpeechActive.current = false;

          setPlaying(false);

          setPaused(false);

          onStateChange?.(false);
        },

        /* ---------------- Playback error ---------------- */

        onError: (message) => {
          if (!isCurrentPlayback()) return;

          generatedSpeechActive.current = false;

          setPlaying(false);

          setPaused(false);

          onStateChange?.(false);

          toast.error(message);
        },
      }
    );
  };

  /* ==================================================
     STOP AUDIO
  ================================================== */

  const stop = () => {
    playbackGeneration.current += 1;

    const element =
      audioRefElement.current;

    if (element) {
      element.pause();

      element.currentTime = 0;
    }

    if (generatedSpeechActive.current) {
      generatedSpeechActive.current = false;

      stopSpeech();
    }

    setPlaying(false);

    setPaused(false);

    setAudioProgress(0);

    onStateChange?.(false);
  };

  /* ==================================================
     PAUSE AND RESUME AUDIO
  ================================================== */

  const togglePause = () => {
    if (
      deleted ||
      deleting ||
      deletionLock.current
    ) {
      return;
    }

    /* ---------------- Saved recording ---------------- */

    if (
      hasSavedAudio &&
      audioRefElement.current
    ) {
      const element =
        audioRefElement.current;

      if (paused) {
        void element.play().catch(() => {
          toast.error(
            `The saved ${label} could not be resumed.`
          );
        });
      } else {
        element.pause();

        setPaused(true);

        setPlaying(false);

        onStateChange?.(false);
      }

      return;
    }

    /* ---------------- Generated speech ---------------- */

    if (paused) {
      resumeSpeech();

      setPaused(false);

      setPlaying(true);

      onStateChange?.(true);
    } else {
      pauseSpeech();

      setPaused(true);

      setPlaying(false);

      onStateChange?.(false);
    }
  };

  /* ==================================================
     DELETE INDIVIDUAL AUDIO WITH UNDO

     1. Stop the selected audio.
     2. Hide the recording immediately.
     3. Show the Undo notification.
     4. Restore the recording if Undo is clicked.
     5. Commit deletion after eight seconds.

     AppState manages the countdown and storage.
  ================================================== */

  const handleDelete = async () => {
    if (
      !allowDelete ||
      !messageId ||
      deleted ||
      deletionLock.current
    ) {
      return;
    }

    deletionLock.current = true;

    setDeleting(true);

    /* Stop audio before scheduling deletion */

    stop();

    try {
      const success =
        await deleteMessageAudio(
          messageId,
          audioKind
        );

      if (!success) {
        toast.error(
          `Could not delete ${label}.`
        );
      }

      /*
       * No window.confirm popup.
       *
       * No duplicate success notification.
       *
       * No manual removal of the audio URL.
       *
       * AppState displays the Undo notification.
       * The audio-loading effect restores playback
       * automatically when Undo is clicked.
       */

    } catch (error) {
      console.error(
        "Unable to delete audio:",
        error
      );

      toast.error(
        `Could not delete ${label}.`
      );
    } finally {
      deletionLock.current = false;

      if (mountedRef.current) {
        setDeleting(false);
      }
    }
  };

  /* ==================================================
     PLAYBACK AVAILABILITY
  ================================================== */

  const unavailable =
    savedRecordingOnly &&
    (
      !hasSavedAudio ||
      audioLoadState === "missing"
    );

  const playbackDisabled =
    deleted ||
    deleting ||
    unavailable ||
    audioLoadState === "loading" ||
    (hasSavedAudio && !audioUrl);

  /* ==================================================
     DELETED AUDIO DISPLAY

     This disappears automatically after Undo.
  ================================================== */

  if (deleted) {
    return (
      <p className="text-xs text-muted-foreground">
        Audio deleted
      </p>
    );
  }

  /* ==================================================
     AUDIO PLAYER INTERFACE
  ================================================== */

  return (
    <div className="space-y-2">

      <div className="flex flex-wrap items-center gap-2">

        {/* ---------------- Saved audio element ---------------- */}

        {audioUrl && (
          <audio
            ref={audioRefElement}

            src={audioUrl}

            preload="metadata"

            onPlay={() => {
              setPlaying(true);

              setPaused(false);

              onStateChange?.(true);
            }}

            onPause={() => {
              const audio =
                audioRefElement.current;

              if (
                audio &&
                !audio.ended &&
                audio.currentTime > 0
              ) {
                setPlaying(false);

                setPaused(true);

                onStateChange?.(false);
              }
            }}

            onTimeUpdate={() => {
              const audio =
                audioRefElement.current;

              setAudioProgress(
                audio &&
                audio.duration &&
                Number.isFinite(audio.duration)
                  ? (
                      audio.currentTime /
                      audio.duration
                    ) * 100
                  : 0
              );
            }}

            onEnded={() => {
              setPlaying(false);

              setPaused(false);

              setAudioProgress(100);

              onStateChange?.(false);
            }}

            onError={() => {
              setPlaying(false);

              setPaused(false);

              onStateChange?.(false);

              toast.error(
                `The saved ${label} could not be decoded.`
              );
            }}

            className="hidden"
          />
        )}

        {/* ---------------- Play / Pause / Resume ---------------- */}

        <Button
          type="button"

          size="sm"

          variant={
            compact
              ? "outline"
              : "default"
          }

          className="rounded-full"

          onClick={
            playing || paused
              ? togglePause
              : start
          }

          disabled={playbackDisabled}

          aria-label={
            playing || paused
              ? paused
                ? `Resume ${label}`
                : `Pause ${label}`
              : `Play ${label}`
          }
        >

          {playing && !paused ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}

          <span>
            {playing || paused
              ? paused
                ? "Resume"
                : "Pause"
              : audioLoadState === "loading"
                ? "Loading"
                : unavailable
                  ? "Unavailable"
                  : "Play"}
          </span>

        </Button>

        {/* ---------------- Stop button ---------------- */}

        <Button
          type="button"

          size="icon"

          variant="ghost"

          className="rounded-full"

          onClick={stop}

          aria-label={`Stop ${label}`}

          title="Stop"

          disabled={
            deleting ||
            (!playing && !paused)
          }
        >
          <Square className="h-4 w-4" />
        </Button>

        {/* ---------------- Replay button ---------------- */}

        <Button
          type="button"

          size="icon"

          variant="ghost"

          className="rounded-full"

          onClick={() => {
            stop();

            start();
          }}

          aria-label={`Replay ${label}`}

          title="Replay"

          disabled={playbackDisabled}
        >
          <RotateCcw className="h-4 w-4" />
        </Button>

        {/* ---------------- Delete button with Undo ---------------- */}

        {allowDelete &&
          messageId &&
          (
            audioKind === "translated" ||
            hasSavedAudio
          ) && (

            <Button
              type="button"

              size="icon"

              variant="ghost"

              className="rounded-full text-destructive hover:text-destructive"

              onClick={() =>
                void handleDelete()
              }

              disabled={deleting}

              aria-label={`Delete ${label}`}

              title={`Delete ${label}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>

          )}

      </div>

      {/* ---------------- Playback information ---------------- */}

      {!hasSavedAudio &&
        !savedRecordingOnly && (

          <p className="text-xs text-muted-foreground">

            {translatedRecordingOnly
              ? "Plays saved audio when available; otherwise generates speech."
              : voice === "male"
                ? "Uses the selected male avatar voice."
                : voice === "female"
                  ? "Uses the selected female avatar voice."
                  : "Uses a matching browser voice or server-generated audio."}

          </p>

        )}

      {/* ---------------- Missing original recording ---------------- */}

      {savedRecordingOnly &&
        !hasSavedAudio && (

          <p className="text-xs text-muted-foreground">

            No saved audio recording is available for this turn.

          </p>

        )}

      {savedRecordingOnly &&
        audioLoadState === "missing" && (

          <p className="text-xs text-muted-foreground">

            The original audio file is not available in this browser’s local storage.

          </p>

        )}

      {/* ---------------- Audio progress bar ---------------- */}

      {hasSavedAudio && audioUrl && (

        <Progress
          value={audioProgress}

          className="h-1.5"

          aria-label={`${label} progress`}
        />

      )}

    </div>
  );
}