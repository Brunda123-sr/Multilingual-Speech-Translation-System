import { ArrowDown } from "lucide-react";

import { AvatarAnimation } from "@/components/AvatarAnimation";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Badge } from "@/components/ui/badge";

import { getLanguage } from "@/lib/languages";

import type {
  ConversationMessage,
  AvatarVoice,
} from "@/lib/types";

import { cn } from "@/lib/utils";

/* ==================================================
   CONVERSATION MESSAGE CARD
================================================== */

export function ConversationMessageCard({
  message,
}: {
  message: ConversationMessage;
}) {

  /* ---------------- Message timestamp ---------------- */

  const time = new Date(
    message.timestamp
  ).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  /* ---------------- Panel identification ---------------- */

  const isUserB = message.panel === "B";

  /* ---------------- Avatar voice selection ---------------- */

  const avatarVoice: AvatarVoice =
    (message.avatarConfig?.base ?? message.avatar) === "boy"
      ? "male"
      : "female";

  /* ==================================================
     MESSAGE CARD INTERFACE
  ================================================== */

  return (
    <article className="glass-panel flex w-full min-w-0 items-start gap-3 rounded-3xl p-4 text-left">

      {/* ---------------- Avatar ---------------- */}

      <div className="shrink-0">

        <AvatarAnimation
          avatar={message.avatar}
          config={message.avatarConfig}
          state="idle"
          size="sm"
          showLabel={false}
        />

      </div>

      <div className="min-w-0 flex-1 space-y-2">

        {/* ---------------- Message header ---------------- */}

        <div className="flex flex-wrap items-center justify-start gap-2">

          <span className="text-sm font-semibold text-navy">
            {message.speakerName}
          </span>

          {/* ---------------- User identification ---------------- */}

          <Badge
            variant="outline"
            className={cn(
              "rounded-full border-0 px-2.5 text-[10px] font-semibold",

              isUserB
                ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                : "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
            )}
          >
            User {message.panel}
          </Badge>

          {/* ---------------- Detected language ---------------- */}

          <Badge
            variant="secondary"
            className="rounded-full text-[10px]"
          >
            Detected:{" "}
            {getLanguage(message.detectedLanguage).name}
          </Badge>

          {/* ---------------- Demo indicator ---------------- */}

          {message.source === "demo" && (

            <Badge
              variant="outline"
              className="rounded-full text-[10px]"
            >
              Demo
            </Badge>

          )}

          {/* ---------------- Timestamp ---------------- */}

          <span className="text-xs text-muted-foreground">
            {time}
          </span>

        </div>

        {/* ---------------- Original text ---------------- */}

        <p className="break-words text-base text-navy">
          {message.originalText}
        </p>

        {/* ---------------- Translation language ---------------- */}

        <div className="flex items-center justify-start gap-2 text-xs text-muted-foreground">

          <ArrowDown className="h-3.5 w-3.5 shrink-0" />

          {getLanguage(message.targetLanguage).name}{" "}
          translation

        </div>

        {/* ---------------- Translated text ---------------- */}

        <p className="break-words text-base font-medium text-primary">
          {message.translatedText}
        </p>

        {/* ==================================================
           AUDIO PLAYBACK CONTROLS
        ================================================== */}

        <div className="flex flex-wrap justify-start gap-3">

          {/* ==================================================
             ORIGINAL RECORDING
          ================================================== */}

          <div className="min-w-0 max-w-full">

            <p className="mb-1 text-[10px] uppercase text-muted-foreground">
              Original recording
            </p>

            <AudioPlayer
              text={message.originalText}

              language={message.detectedLanguage}

              compact

              audioRef={message.originalAudioRef}

              userId={message.userId}

              messageId={message.id}

              label="original recording"

              savedRecordingOnly

              allowDelete

              audioKind="original"
            />

          </div>

          {/* ==================================================
             TRANSLATED SPEECH
          ================================================== */}

          <div className="min-w-0 max-w-full">

            <p className="mb-1 text-[10px] uppercase text-muted-foreground">
              Translated speech
            </p>

            <AudioPlayer
              text={message.translatedText}

              language={message.targetLanguage}

              voice={avatarVoice}

              compact

              audioRef={message.translatedAudioRef}

              userId={message.userId}

              messageId={message.id}

              label="translated speech"

              remoteFallback

              translatedRecordingOnly

              allowDelete

              audioKind="translated"
            />

          </div>

        </div>

      </div>

    </article>
  );
}