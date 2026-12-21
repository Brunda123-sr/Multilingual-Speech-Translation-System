import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { UserPanel } from "@/components/UserPanel";
import { Button } from "@/components/ui/button";
import { useTranslationPipeline } from "@/hooks/use-translation-pipeline";
import { useAppState } from "@/lib/app-state";
import type { LanguageCode } from "@/lib/languages";

export function TranslatorWorkspace({ compact = false }: { compact?: boolean }) {
  const { user, messages, clearCurrent, getActiveAvatar } = useAppState();
  const [targetA, setTargetA] = useState<LanguageCode>("hi");
  const [targetB, setTargetB] = useState<LanguageCode>("te");
  const [speechA, setSpeechA] = useState<LanguageCode>("te");
  const [speechB, setSpeechB] = useState<LanguageCode>("hi");
  const pipelineA = useTranslationPipeline("A", user?.displayName ?? "User A");
  const pipelineB = useTranslationPipeline("B", "User B");
  const configA = getActiveAvatar("A");
  const configB = getActiveAvatar("B");
  const avatarA = configA?.base ?? user?.avatar ?? "girl";
  const avatarB = configB?.base ?? (avatarA === "girl" ? "boy" : "girl");

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <UserPanel panel="A" title="User A" avatar={avatarA} avatarConfig={configA} target={targetA} onTargetChange={setTargetA} pipeline={pipelineA} speakLanguage={speechA} onSpeakLanguageChange={setSpeechA} />
        <UserPanel panel="B" title="User B" avatar={avatarB} avatarConfig={configB} target={targetB} onTargetChange={setTargetB} pipeline={pipelineB} speakLanguage={speechB} onSpeakLanguageChange={setSpeechB} />
      </div>
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <p className="text-sm text-muted-foreground">{messages.length} translated {messages.length === 1 ? "turn" : "turns"} · saved to History automatically</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={clearCurrent} disabled={messages.length === 0}>
              <Trash2 /> Clear current
            </Button>
            <Button onClick={clearCurrent} disabled={messages.length === 0}>
              <Plus /> New conversation
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}