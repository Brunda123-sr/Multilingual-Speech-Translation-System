import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquare, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { ConversationMessageCard } from "@/components/ConversationMessageCard";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/app-state";

export const Route = createFileRoute("/conversation")({ head: () => ({ meta: [
  { title: "Conversation — Speech Translation" }, { name: "description", content: "Review the current multilingual conversation timeline." }, { property: "og:title", content: "Conversation Timeline" }, { property: "og:description", content: "Original and translated speech in chronological order." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: ConversationPage });

function ConversationPage() {
  const { messages, clearCurrent } = useAppState();
  return <AuthenticatedPage><AppShell title="Conversation" description="Original speech and translation, in order.">
    <div className="mx-auto max-w-4xl space-y-5">
       <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{messages.length} {messages.length === 1 ? "turn" : "turns"} · saved automatically</p><div className="flex gap-2"><Button variant="outline" disabled={!messages.length} onClick={clearCurrent}><Trash2 /> Clear current</Button><Button disabled={!messages.length} onClick={clearCurrent}><Plus /> New conversation</Button></div></div>
      {messages.length ? messages.map((message) => <ConversationMessageCard key={message.id} message={message} />) : <div className="rounded-lg border border-dashed bg-card/60 px-6 py-16 text-center"><MessageSquare className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-4 text-lg font-semibold text-navy">No conversation yet</h2><p className="mt-2 text-sm text-muted-foreground">Start speaking or run the guided demo to create a timeline.</p><div className="mt-5 flex justify-center gap-2"><Button asChild><Link to="/translator">Open translator</Link></Button><Button asChild variant="outline"><Link to="/demo">Run demo</Link></Button></div></div>}
    </div>
  </AppShell></AuthenticatedPage>;
}