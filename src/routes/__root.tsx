import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { AppStateProvider } from "@/lib/app-state";

import appCss from "../styles.css?url";

/* ==================================================
   NOT FOUND COMPONENT
================================================== */

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">
          404
        </h1>

        <h2 className="mt-4 text-xl font-semibold text-foreground">
          Page not found
        </h2>

        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ==================================================
   ERROR COMPONENT
================================================== */

function ErrorComponent({
  error,
  reset,
}: ErrorComponentProps) {
  const router = useRouter();

  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try
          refreshing or head back home.
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>

          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

/* ==================================================
   ROOT ROUTE
================================================== */

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: () => ({
    meta: [
      {
        charSet: "utf-8",
      },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1",
      },
      {
        title: "Multilingual Speech Translation System",
      },
      {
        name: "description",
        content:
          "A multilingual speech translation platform featuring two-way conversations, live transcription, language translation, audio playback and customizable avatars.",
      },
      {
        name: "author",
        content: "Multilingual Speech Translation System",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        property: "og:title",
        content: "Multilingual Speech Translation System",
      },
      {
        property: "og:description",
        content:
          "Connect across languages through speech recognition, translation and audio playback.",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
      {
        name: "twitter:title",
        content: "Multilingual Speech Translation System",
      },
      {
        name: "twitter:description",
        content:
          "A multilingual speech translation and conversation platform.",
      },
    ],

    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap",
      },
      {
        rel: "icon",
        href: "/favicon.svg",
        type: "image/svg+xml",
      },
    ],
  }),

  shellComponent: RootShell,

  component: RootComponent,

  notFoundComponent: NotFoundComponent,

  errorComponent: ErrorComponent,
});

/* ==================================================
   ROOT SHELL
================================================== */

function RootShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>

      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/* ==================================================
   ROOT COMPONENT
================================================== */

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AppStateProvider>
        <Outlet />

        {/* Global notifications and Undo messages */}

        <Toaster
          richColors
          position="bottom-right"
          visibleToasts={5}
          expand
          gap={12}
          offset={24}
          toastOptions={{
            classNames: {
              toast: "rounded-2xl shadow-lg",
              title: "font-semibold",
              actionButton:
                "!bg-primary !text-primary-foreground !rounded-lg !font-semibold",
            },
          }}
        />
      </AppStateProvider>
    </QueryClientProvider>
  );
}