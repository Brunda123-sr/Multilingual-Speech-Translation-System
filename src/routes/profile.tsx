import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Pencil } from "lucide-react";
import girlAvatar from "@/assets/avatar-girl.jpg";
import boyAvatar from "@/assets/avatar-boy.jpg";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { AvatarAnimation } from "@/components/AvatarAnimation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppState } from "@/lib/app-state";
import type { AvatarId } from "@/lib/types";
import { cn } from "@/lib/utils";

const PROFILE_AVATAR_SOURCES: Record<AvatarId, string> = {
  girl: girlAvatar,
  boy: boyAvatar,
};

export const Route = createFileRoute("/profile")({ head: () => ({ meta: [
  { title: "Profile — Speech Translation" }, { name: "description", content: "Manage your local demo profile and avatar." }, { property: "og:title", content: "Translation Profile" }, { property: "og:description", content: "Manage your display name and professional avatar." }, { property: "og:type", content: "profile" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: ProfilePage });

function ProfilePage() { const { user, updateUser, setAvatar, getActiveAvatar } = useAppState(); const activeAvatar = getActiveAvatar("A"); const [name, setName] = useState(user?.displayName ?? ""); useEffect(() => setName(user?.displayName ?? ""), [user?.displayName]); const submit = (e: FormEvent) => { e.preventDefault(); if (name.trim()) updateUser({ displayName: name.trim() }); }; return <AuthenticatedPage><AppShell title="Profile" description="Personalize how you appear in conversations."><div className="mx-auto max-w-2xl space-y-8">
  <section className="flex flex-col items-center gap-6 border-b border-border pb-8 sm:flex-row"><AvatarAnimation avatar={activeAvatar?.base ?? user?.avatar ?? "girl"} config={activeAvatar} size="lg" showLabel={false} /><div><h2 className="text-2xl font-bold text-navy">{user?.displayName}</h2><p className="mt-1 text-sm text-muted-foreground">{user?.email}</p>{activeAvatar && <p className="mt-2 text-xs font-medium text-primary">Active avatar: {activeAvatar.name}</p>}<Button asChild variant="outline" size="sm" className="mt-4"><Link to="/create-avatar"><Pencil /> Change Avatar</Link></Button></div></section>
  <form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="displayName">Display name</Label><Input id="displayName" value={name} onChange={(e) => setName(e.target.value)} required /></div><div className="space-y-2"><Label>Email address</Label><Input value={user?.email ?? ""} disabled /></div><Button type="submit"><Check /> Save profile</Button></form>
  <section><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-navy">My Avatar</h2><Button asChild variant="link"><Link to="/create-avatar">Customize again</Link></Button></div><div className="mt-4 grid grid-cols-2 gap-4">{(["girl", "boy"] as AvatarId[]).map((avatar) => <button type="button" key={avatar} onClick={() => setAvatar(avatar)} className={cn("rounded-lg border bg-card p-3", user?.avatar === avatar && "border-primary ring-2 ring-primary/20")}><img src={PROFILE_AVATAR_SOURCES[avatar]} alt={avatar === "girl" ? "Professional woman avatar" : "Professional man avatar"} width={1024} height={1024} className="mx-auto h-24 w-24 rounded-full object-cover" /><span className="mt-2 block text-sm font-medium text-navy">{avatar === "girl" ? "Girl base" : "Boy base"}</span></button>)}</div></section>
  </div></AppShell></AuthenticatedPage>; }