import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, History, Languages, MessageSquare, Play, Radio, Settings } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { AvatarAnimation } from "@/components/AvatarAnimation";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/app-state";

export const Route = createFileRoute("/home")({ head: () => ({ meta: [
  { title: "Home — Multilingual Speech Translation" }, { name: "description", content: "Your two-way workspace for 25 major Indian languages." },
  { property: "og:title", content: "Speech Translation Home" }, { property: "og:description", content: "Start a live or demo multilingual conversation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: HomePage });

function HomePage() {
  const { user, conversations, messages, getActiveAvatar } = useAppState(); const activeAvatar = getActiveAvatar("A");
  return <AuthenticatedPage><AppShell title={`Hello, ${user?.displayName ?? "there"}`} description="Ready to make every conversation understood?">
    <div className="space-y-8">
      <section className="grid items-center gap-8 border-b border-border pb-8 lg:grid-cols-[1fr_auto]">
        <div><p className="text-sm font-semibold text-primary">25 INDIAN LANGUAGES. ONE CONVERSATION.</p><h2 className="mt-3 max-w-3xl text-3xl font-bold leading-tight text-navy md:text-5xl">Speak freely. We’ll handle the language.</h2><p className="mt-4 max-w-2xl text-muted-foreground">Automatic detection and target-language translation keep both sides of the conversation moving. Voice availability depends on the browser and device.</p><div className="mt-6 flex flex-wrap gap-3"><Button asChild size="lg"><Link to="/translator"><Radio /> Start translating</Link></Button><Button asChild size="lg" variant="outline"><Link to="/demo"><Play /> Run demo</Link></Button></div></div>
        <AvatarAnimation avatar={activeAvatar?.base ?? user?.avatar ?? "girl"} config={activeAvatar} state="idle" size="lg" />
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[{ label: "Current turns", value: messages.length, icon: MessageSquare }, { label: "Saved conversations", value: conversations.length, icon: History }, { label: "Supported languages", value: 25, icon: Languages }].map(({ label, value, icon: Icon }) => <article key={label} className="rounded-lg border bg-card p-5"><Icon className="h-5 w-5 text-primary" /><p className="mt-5 text-3xl font-bold text-navy">{value}</p><p className="mt-1 text-sm text-muted-foreground">{label}</p></article>)}
      </section>
      <section><div className="mb-4 flex items-end justify-between"><div><h2 className="text-xl font-bold text-navy">Quick access</h2><p className="text-sm text-muted-foreground">Continue where you left off.</p></div></div><div className="grid gap-3 md:grid-cols-3">{[{ to: "/conversation" as const, title: "Conversation timeline", text: "Review the current two-way exchange.", icon: MessageSquare }, { to: "/history" as const, title: "Saved history", text: "Return to earlier conversations.", icon: History }, { to: "/settings" as const, title: "Voice settings", text: "Tune playback speed and volume.", icon: Settings }].map(({ to, title, text, icon: Icon }) => <Link key={to} to={to} className="group flex items-start gap-4 rounded-lg border bg-card p-5 transition hover:border-primary"><span className="rounded-lg bg-secondary p-2 text-primary"><Icon className="h-5 w-5" /></span><span className="flex-1"><span className="block font-semibold text-navy">{title}</span><span className="mt-1 block text-sm text-muted-foreground">{text}</span></span><ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" /></Link>)}</div></section>
    </div>
  </AppShell></AuthenticatedPage>;
}