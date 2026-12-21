import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { AuthenticatedPage } from "@/components/AuthenticatedPage";
import { TranslatorWorkspace } from "@/components/TranslatorWorkspace";

export const Route = createFileRoute("/translator")({ head: () => ({ meta: [
  { title: "Translator — Multilingual Speech Translation" }, { name: "description", content: "Translate two-way speech across 25 major Indian languages." }, { property: "og:title", content: "Live Speech Translator" }, { property: "og:description", content: "Independent speech translation controls for two people." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
] }), component: () => <AuthenticatedPage><AppShell title="Live translator" description="Each person can speak and listen in their preferred language."><TranslatorWorkspace /></AppShell></AuthenticatedPage> });