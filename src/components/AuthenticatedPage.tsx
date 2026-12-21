import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAppState } from "@/lib/app-state";

export function AuthenticatedPage({ children }: { children: ReactNode }) {
  const { hydrated, user } = useAppState();

  if (!hydrated) {
    return (
      <div className="surface-aurora flex min-h-screen items-center justify-center px-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/20 border-t-primary" aria-label="Loading" />
      </div>
    );
  }

  if (!user) return <Navigate to="/" />;
  if (!user.avatar) return <Navigate to="/avatar" />;
  return children;
}