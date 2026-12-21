import { useEffect, useState } from "react";
import { motion } from "motion/react";

import {
  AlertCircle,
  Languages,
  Mic,
  MicOff,
  Palette,
  RefreshCw,
  Volume2,
} from "lucide-react";

import { Link } from "@tanstack/react-router";

import { AvatarAnimation } from "@/components/AvatarAnimation";
import { AudioPlayer } from "@/components/AudioPlayer";
import { LanguageSelector } from "@/components/LanguageSelector";
import { TranslationStatus } from "@/components/TranslationStatus";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  getLanguage,
  type LanguageCode,
} from "@/lib/languages";

import { useAppState } from "@/lib/app-state";

import type {
  AvatarConfiguration,
  AvatarId,
  AvatarVoice,
  PanelId,
} from "@/lib/types";

import type {
  useTranslationPipeline,
} from "@/hooks/use-translation-pipeline";

/* ==================================================
   USER PANEL
================================================== */

export function UserPanel({
  panel,
  title,
  avatar,
  avatarConfig,
  target,
  onTargetChange,
  pipeline,
  speakLanguage,
  onSpeakLanguageChange,
}: {
  panel: PanelId;
  title: string;
  avatar: AvatarId;
  avatarConfig?: AvatarConfiguration | undefined;
  target: LanguageCode;
  onTargetChange: (code: LanguageCode) => void;
  pipeline: ReturnType<typeof useTranslationPipeline>;
  speakLanguage: LanguageCode;
  onSpeakLanguageChange: (code: LanguageCode) => void;
}) {

  /* ==================================================
     APP STATE
  ================================================== */

  const {
    user,
    messages,
    conversations,
    isAudioDeleted,
  } = useAppState();

  const {
    stage,
    avatarState,
    interim,
    result,
    error,
    listening,
    stopListening,
    clearWithUndo,
  } = pipeline;

  /* ==================================================
     SPEAKER STATE
  ================================================== */

  const [speakingNow, setSpeakingNow] =
    useState(false);

  /* ==================================================
     SELECTED AVATAR
  ================================================== */

  const selectedAvatar =
    avatarConfig?.base ?? avatar;

  /* ==================================================
     SELECTED AVATAR VOICE
  ================================================== */

  const selectedVoice: AvatarVoice =
    selectedAvatar === "boy"
      ? "male"
      : "female";

  /*
   * Preserve the voice used during translation.
   *
   * If a translation result exists, use its voice.
   * Otherwise, use the currently selected avatar.
   */

  const playbackVoice: AvatarVoice =
    result?.voice ?? selectedVoice;

  /* ==================================================
     PRESERVE TRANSLATION TARGET LANGUAGE

     Changing the language selector must not change
     the language of an existing translation.
  ================================================== */

  const translationTarget =
    result?.target ?? target;

  /* ==================================================
     FIND SAVED CONVERSATION MESSAGE

     Retrieve the latest audio references from
     AppState, including restored recordings.
  ================================================== */

  const savedMessage = result
    ? (
        messages.find(
          (message) =>
            message.id === result.messageId
        ) ??
        conversations
          .flatMap(
            (conversation) =>
              conversation.messages
          )
          .find(
            (message) =>
              message.id === result.messageId
          )
      )
    : undefined;

  /* ==================================================
     AUDIO DELETION STATUS
  ================================================== */

  const originalAudioDeleted = Boolean(
    result &&
      isAudioDeleted(
        result.messageId,
        "original"
      )
  );

  const translatedAudioDeleted = Boolean(
    result &&
      isAudioDeleted(
        result.messageId,
        "translated"
      )
  );

  /* ==================================================
     ORIGINAL AUDIO REFERENCE

     Restore the saved recording when Undo
     is clicked.
  ================================================== */

  const originalAudioRef =
    originalAudioDeleted
      ? null
      : savedMessage?.originalAudioRef ??
        result?.originalAudioRef ??
        null;

  /* ==================================================
     TRANSLATED AUDIO REFERENCE
  ================================================== */

  const translatedAudioRef =
    translatedAudioDeleted
      ? null
      : savedMessage?.translatedAudioRef ??
        null;

  /* ==================================================
     SPEAKER ACTIVITY
  ================================================== */

  const isSpeaking =
    Boolean(result) &&
    !translatedAudioDeleted &&
    (
      speakingNow ||
      stage === "playing"
    );

  /* ==================================================
     RESET SPEAKER STATUS

     Prevent the avatar from continuing its speaking
     animation after clearing or deleting audio.
  ================================================== */

  useEffect(() => {
    setSpeakingNow(false);
  }, [result?.messageId]);

  useEffect(() => {
    if (translatedAudioDeleted) {
      setSpeakingNow(false);
    }
  }, [translatedAudioDeleted]);

  /* ==================================================
     CLEANUP
  ================================================== */

  useEffect(() => {
    return () => {
      stopListening();
    };
  }, [stopListening]);

  /* ==================================================
     CLEAR TRANSLATION WITH UNDO
  ================================================== */

  const handleClear = () => {
    setSpeakingNow(false);

    clearWithUndo();
  };

  /* ==================================================
     USER PANEL INTERFACE
  ================================================== */

  return (
    <Card className="glass-panel overflow-hidden rounded-3xl border-0">

      {/* ==================================================
          PANEL HEADER
      ================================================== */}

      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-2">

        <div className="flex items-center gap-3">

          <AvatarAnimation
            avatar={selectedAvatar}
            config={avatarConfig}
            state={
              isSpeaking
                ? "speaking"
                : translatedAudioDeleted &&
                    avatarState === "speaking"
                  ? "idle"
                  : avatarState
            }
            size="sm"
            showLabel={false}
          />

          <div>

            <CardTitle className="text-lg">
              {title}
            </CardTitle>

            <p className="text-xs text-muted-foreground">
              Panel {panel} · independent controls
            </p>

          </div>

        </div>

        <Badge
          variant={
            listening
              ? "default"
              : "secondary"
          }
          className="rounded-full"
        >

          {listening
            ? "● Recording"
            : "Ready"}

        </Badge>

      </CardHeader>

      <CardContent className="space-y-4">

        {/* ==================================================
            LANGUAGE SELECTION
        ================================================== */}

        <div className="space-y-3">

          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">

            <LanguageSelector
              id={`target-${panel}`}
              value={target}
              onChange={onTargetChange}
              label="Target language"
            />

            <LanguageSelector
              id={`mic-lang-${panel}`}
              value={speakLanguage}
              onChange={onSpeakLanguageChange}
              label="Microphone language"
              showRecognitionHint
            />

          </div>

          {/* ---------------- Microphone instructions ---------------- */}

          <p className="text-xs leading-relaxed text-muted-foreground">

            Speak in {getLanguage(speakLanguage).name}.
            Press Stop when finished.

          </p>

          <p className="text-xs text-muted-foreground">

            Server recognition is used when browser recognition
            is unavailable.

          </p>

        </div>

        {/* ==================================================
            AVATAR AND RECORDING CONTROLS
        ================================================== */}

        <div className="flex flex-wrap items-center gap-2">

          {/* ---------------- Change avatar ---------------- */}

          <Button
            asChild
            type="button"
            variant="outline"
            className="rounded-full"
          >

            <Link
              to="/create-avatar"
              search={{ panel }}
            >

              <Palette className="h-4 w-4" />

              {avatarConfig
                ? "Change Avatar"
                : "Create Avatar"}

            </Link>

          </Button>

          {/* ---------------- Speak / Stop button ---------------- */}

          <Button
            type="button"
            size="lg"

            variant={
              listening
                ? "destructive"
                : "default"
            }

            className="rounded-full px-6"

            onClick={() => {
              if (listening) {
                pipeline.stopListening();
              } else {
                setSpeakingNow(false);

                void pipeline.startListening(
                  target,
                  speakLanguage
                );
              }
            }}

            aria-label={
              listening
                ? `Stop recording for ${title}`
                : `Start speaking as ${title}`
            }
          >

            {listening ? (

              <MicOff className="h-5 w-5" />

            ) : (

              <Mic className="h-5 w-5" />

            )}

            {listening
              ? "Stop"
              : "Speak"}

          </Button>

          {/* ---------------- Speaker status ---------------- */}

          <span
            className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground"
            title="Speaker status"
          >

            <Volume2
              className="h-4 w-4"
              aria-hidden
            />

            Speaker {isSpeaking ? "playing" : "ready"}

          </span>

          {/* ---------------- Selected voice indicator ---------------- */}

          <span
            className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground"
            title="Selected avatar voice"
          >

            Voice: {selectedVoice === "male" ? "Male" : "Female"}

          </span>

          {/* ==================================================
              CLEAR BUTTON WITH UNDO

              Clear the selected panel immediately.
              Show the eight-second Undo notification.
          ================================================== */}

          {result && (

            <Button
              type="button"
              variant="ghost"
              className="rounded-full"

              onClick={handleClear}

              aria-label="Clear this panel"

              title="Clear translation"
            >

              <RefreshCw className="h-4 w-4" />

              Clear

            </Button>

          )}

        </div>

        {/* ==================================================
            LISTENING ANIMATION
        ================================================== */}

        {listening && (

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 text-sm font-medium text-primary"
          >

            <span className="flex gap-0.5">

              {[0, 1, 2, 3, 4].map((i) => (

                <motion.span
                  key={i}

                  className="w-1 rounded-full bg-primary"

                  animate={{
                    height: [6, 18, 10, 20, 6],
                  }}

                  transition={{
                    duration: 0.9,
                    repeat: Infinity,
                    delay: i * 0.1,
                  }}
                />

              ))}

            </span>

            🎤 Listening…

          </motion.div>

        )}

        {/* ==================================================
            LIVE TRANSCRIPTION
        ================================================== */}

        <div className="space-y-1.5 rounded-2xl border border-border bg-card/70 p-4">

          <p className="text-xs font-medium text-muted-foreground">

            Live transcription

          </p>

          <p className="min-h-6 text-base text-navy">

            {interim || (

              <span className="text-muted-foreground/60">

                Nothing captured yet.

              </span>

            )}

          </p>

          {/* ---------------- Detected language ---------------- */}

          {result && (

            <p className="text-xs text-muted-foreground">

              Detected language:{" "}

              <span className="font-semibold text-primary">

                {getLanguage(result.detected).name}

              </span>

            </p>

          )}

          {/* ==================================================
              ORIGINAL AUDIO RECORDING

              Original audio retains the user's actual
              microphone voice.

              Supports audio deletion and Undo.
          ================================================== */}

          {result && (

            <div className="mt-3 border-t border-border pt-3">

              <p className="mb-1 text-[10px] uppercase text-muted-foreground">

                Original recording

              </p>

              <AudioPlayer
                key={`${result.messageId}-original`}

                text={result.original}

                language={result.detected}

                compact

                audioRef={originalAudioRef}

                userId={user?.email}

                label="original recording"

                savedRecordingOnly

                messageId={result.messageId}

                audioKind="original"

                allowDelete
              />

            </div>

          )}

        </div>

        {/* ==================================================
            TRANSLATION PROGRESS
        ================================================== */}

        <TranslationStatus stage={stage} />

        {/* ==================================================
            TRANSLATED TEXT AND AUDIO
        ================================================== */}

        {result && (

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3 rounded-2xl bg-secondary p-4"
          >

            {/* ---------------- Translation language ---------------- */}

            <p className="flex items-center gap-2 text-xs font-medium text-secondary-foreground">

              <Languages className="h-3.5 w-3.5" />

              {getLanguage(translationTarget).name} translation

            </p>

            {/* ---------------- Translated text ---------------- */}

            <p className="text-lg font-medium text-navy">

              {result.translated}

            </p>

            {/* ---------------- Translation voice information ---------------- */}

            <p className="flex items-center gap-2 text-xs text-muted-foreground">

              <Volume2 className="h-3.5 w-3.5" />

              {playbackVoice === "male"

                ? "Male avatar voice"

                : playbackVoice === "female"

                  ? "Female avatar voice"

                  : "Default avatar voice"}

            </p>

            {/* ==================================================
                TRANSLATED AUDIO PLAYER

                1. Play the saved translated recording.
                2. Generate speech when no recording exists.
                3. Preserve the selected avatar voice.
                4. Support deletion with Undo.
                5. Reload restored audio automatically.
            ================================================== */}

            <AudioPlayer
              key={`${result.messageId}-translated`}

              text={result.translated}

              language={translationTarget}

              voice={playbackVoice}

              compact

              audioRef={translatedAudioRef}

              userId={user?.email}

              label="translated audio"

              messageId={result.messageId}

              audioKind="translated"

              remoteFallback

              allowDelete

              onStateChange={setSpeakingNow}
            />

          </motion.div>

        )}

        {/* ==================================================
            ERROR HANDLING
        ================================================== */}

        {error && (

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">

            <AlertCircle className="h-4 w-4" />

            <span className="flex-1">

              {error}

            </span>

            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setSpeakingNow(false);

                pipeline.retry();
              }}
            >

              Retry

            </Button>

          </div>

        )}

      </CardContent>

    </Card>
  );
}