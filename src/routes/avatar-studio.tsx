import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/avatar-studio")({
  beforeLoad: () => { throw redirect({ to: "/create-avatar", replace: true }); },
  head: () => ({ meta: [
    { title: "Avatar Studio — Multilingual Speech Translation System" },
    { name: "description", content: "Create and manage realistic digital avatars for two-way speech translation." },
    { property: "og:title", content: "Avatar Studio" },
    { property: "og:description", content: "Customize professional digital identities for multilingual conversations." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
});