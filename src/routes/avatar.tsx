import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { Check, Waves } from "lucide-react";
import { AvatarAnimation, AVATAR_SOURCES } from "@/components/AvatarAnimation";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/app-state";
import type { AvatarId } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/avatar")({
  head: () => ({ meta: [
    { title: "Choose Avatar — Speech Translation" }, { name: "description", content: "Choose your professional conversation avatar." },
    { property: "og:title", content: "Choose Your Avatar" }, { property: "og:description", content: "Personalize your multilingual translation workspace." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: AvatarPage,
});

function AvatarPage() {
  const { hydrated, user, setAvatar } = useAppState();
  const navigate = useNavigate({ from: "/avatar" });
  if (!hydrated) return <div className="surface-aurora min-h-screen" />;
  if (!user) return <Navigate to="/" />;
  const choose = (avatar: AvatarId) => { setAvatar(avatar); void navigate({ to: "/home" }); };
  return (
    <main className="surface-aurora min-h-screen px-4 py-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-primary p-2 text-primary-foreground"><Waves className="h-5 w-5" /></span><span className="text-sm font-bold text-navy">Multilingual Speech Translation System</span></div>
        <section className="py-14 text-center">
          <p className="text-sm font-semibold text-primary">WELCOME, {user.displayName.toUpperCase()}</p>
          <h1 className="mt-3 text-3xl font-bold text-navy md:text-5xl">Choose your conversation avatar</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">Your avatar responds visually as the system listens, processes, translates, and speaks.</p>
          <div className="mx-auto mt-10 grid max-w-2xl gap-5 sm:grid-cols-2">
            {(["girl", "boy"] as AvatarId[]).map((avatar) => (
              <button key={avatar} type="button" onClick={() => choose(avatar)} className={cn("group relative rounded-2xl border bg-card p-6 text-left shadow-soft transition hover:-translate-y-1 hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", user.avatar === avatar && "border-primary ring-2 ring-primary/20")}>
                {user.avatar === avatar && <span className="absolute right-4 top-4 rounded-full bg-primary p-1 text-primary-foreground"><Check className="h-4 w-4" /></span>}
                <img src={AVATAR_SOURCES[avatar]} alt={avatar === "girl" ? "Professional woman avatar" : "Professional man avatar"} width={1024} height={1024} className="mx-auto aspect-square w-full max-w-52 rounded-full object-cover" />
                <h2 className="mt-5 text-center text-lg font-semibold text-navy">{avatar === "girl" ? "Maya" : "Arjun"}</h2>
                <p className="mt-1 text-center text-xs text-muted-foreground">Professional digital guide</p>
              </button>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap justify-center gap-6">{(["idle", "listening", "processing", "translating", "speaking"] as const).map((state) => <AvatarAnimation key={state} avatar={user.avatar ?? "girl"} state={state} size="sm" />)}</div>
          <Button className="mt-10" disabled={!user.avatar} onClick={() => void navigate({ to: "/home" })}>Continue with selected avatar</Button>
        </section>
      </div>
    </main>
  );
}