import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { AvatarStudio } from "@/components/avatar/AvatarStudio";
import type { PanelId } from "@/lib/types";

export const Route = createFileRoute("/create-avatar")({
  validateSearch: (search: Record<string, unknown>): { panel?: PanelId } => search["panel"] === "A" || search["panel"] === "B" ? { panel: search["panel"] } : {},
  head: () => ({ meta: [
    { title: "Create Your Avatar — Multilingual Speech Translation System" },
    { name: "description", content: "Create, save, and manage realistic digital avatars independently for User A and User B." },
    { property: "og:title", content: "Create Your Avatar" },
    { property: "og:description", content: "Build realistic digital identities for multilingual conversations." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CreateAvatarPage,
});

function CreateAvatarPage() {
  const { panel } = Route.useSearch();
  return <AuthenticatedPage><AppShell title="Create Your Avatar" description="Build an independent visual identity for either side of the conversation."><AvatarStudio initialPanel={panel ?? "A"} /></AppShell></AuthenticatedPage>;
}