import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, History, Search, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { ConversationMessageCard } from "@/components/ConversationMessageCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppState } from "@/lib/app-state";
import { LANGUAGES, getLanguage } from "@/lib/languages";

type DateFilter = "all" | "today" | "yesterday" | "week" | "older";

function matchesDate(timestamp: number, filter: DateFilter) {
  if (filter === "all") return true;
  const now = new Date(); const date = new Date(timestamp);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (filter === "today") return day === today;
  if (filter === "yesterday") return day === today - 86400000;
  if (filter === "week") return day >= today - 6 * 86400000;
  return day < today - 6 * 86400000;
}

export const Route = createFileRoute("/history")({ head: () => ({ meta: [
  { title: "History — Speech Translation" }, { name: "description", content: "Browse saved multilingual conversations." }, { property: "og:title", content: "Translation History" }, { property: "og:description", content: "Review saved speech translation sessions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: HistoryPage });

function HistoryPage() {
  const { conversations, clearHistory, deleteConversation } = useAppState();
  const [openId, setOpenId] = useState<string | null>(null);
  const [search, setSearch] = useState(""); const [language, setLanguage] = useState("all"); const [date, setDate] = useState<DateFilter>("all");
  const query = search.trim().toLocaleLowerCase();
  const filtered = conversations.filter((conversation) => matchesDate(conversation.startedAt, date) && conversation.messages.some((message) => {
    const languageMatch = language === "all" || message.detectedLanguage === language || message.targetLanguage === language;
    const textMatch = !query || [message.originalText, message.translatedText, message.speakerName, conversation.title, getLanguage(message.detectedLanguage).name, getLanguage(message.targetLanguage).name].some((value) => value.toLocaleLowerCase().includes(query));
    return languageMatch && textMatch;
  }));
  return <AuthenticatedPage><AppShell title="History" description="Saved locally on this device."><div className="mx-auto max-w-4xl space-y-4">
    <div className="grid gap-3 rounded-lg border bg-card p-4 md:grid-cols-[1fr_12rem_10rem]"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search text, language, or conversation" className="pl-9" /></div><Select value={language} onValueChange={setLanguage}><SelectTrigger aria-label="Filter by language"><SelectValue placeholder="All languages" /></SelectTrigger><SelectContent><SelectItem value="all">All languages</SelectItem>{LANGUAGES.map((item) => <SelectItem key={item.code} value={item.code}>{item.name}</SelectItem>)}</SelectContent></Select><Select value={date} onValueChange={(value) => setDate(value as DateFilter)}><SelectTrigger aria-label="Filter by date"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Any date</SelectItem><SelectItem value="today">Today</SelectItem><SelectItem value="yesterday">Yesterday</SelectItem><SelectItem value="week">This week</SelectItem><SelectItem value="older">Older</SelectItem></SelectContent></Select></div>
    <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{filtered.length} of {conversations.length} saved {conversations.length === 1 ? "conversation" : "conversations"}</p><Button variant="outline" disabled={!conversations.length} onClick={clearHistory}><Trash2 /> Clear history</Button></div>
    {!conversations.length && <div className="rounded-lg border border-dashed bg-card/60 px-6 py-16 text-center"><History className="mx-auto h-8 w-8 text-primary" /><h2 className="mt-4 text-lg font-semibold text-navy">No translations yet</h2><p className="mt-2 text-sm text-muted-foreground">Your translated conversations will appear here automatically.</p><Button asChild className="mt-5"><Link to="/translator">Start translating</Link></Button></div>}
    {conversations.length > 0 && !filtered.length && <div className="rounded-lg border border-dashed bg-card/60 px-6 py-12 text-center"><Search className="mx-auto h-7 w-7 text-primary" /><h2 className="mt-3 font-semibold text-navy">No matching translations</h2><p className="mt-1 text-sm text-muted-foreground">Try another search or filter.</p></div>}
    {filtered.map((conversation) => { const open = openId === conversation.id; const first = conversation.messages[0]; return <article key={conversation.id} className="rounded-lg border bg-card"><div className="flex items-center gap-3 p-4"><button type="button" onClick={() => setOpenId(open ? null : conversation.id)} className="flex min-w-0 flex-1 items-center gap-4 text-left"><span className="rounded-lg bg-secondary p-2 text-primary"><History className="h-5 w-5" /></span><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy">{first ? `${getLanguage(first.detectedLanguage).name} → ${getLanguage(first.targetLanguage).name}` : conversation.title}</span><span className="mt-1 block text-xs text-muted-foreground">Session · {new Date(conversation.startedAt).toLocaleString()} · {conversation.messages.length} turns</span>{first && <><span className="mt-2 block truncate text-sm text-navy">“{first.originalText}”</span><span className="block truncate text-sm font-medium text-primary">“{first.translatedText}”</span></>}</span>{open ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}</button><Button size="icon" variant="ghost" aria-label="Delete conversation" onClick={() => deleteConversation(conversation.id)}><Trash2 /></Button></div>{open && <div className="space-y-3 border-t p-4">{conversation.messages.map((message) => <ConversationMessageCard key={message.id} message={message} />)}</div>}</article>; })}
  </div></AppShell></AuthenticatedPage>;
}