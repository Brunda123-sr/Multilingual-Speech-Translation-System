import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  History,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Play,
  Settings,
  Palette,
  User,
  Waves,
  X,
} from "lucide-react";
import { AVATAR_SOURCES } from "@/components/AvatarAnimation";
import { Button } from "@/components/ui/button";
import { useAppState } from "@/lib/app-state";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/translator", label: "Translator", icon: Mic },
  { to: "/conversation", label: "Conversation", icon: MessageSquare },
  { to: "/history", label: "History", icon: History },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/create-avatar", label: "Create Avatar", icon: Palette },
  { to: "/demo", label: "Demo Mode", icon: Play },
] as const;

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const { user, logout, getActiveAvatar } = useAppState();
  const activeAvatar = getActiveAvatar("A");
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    void navigate({ to: "/" });
  };

  const sidebar = (
    <nav className="flex h-full flex-col gap-1 p-4" aria-label="Main navigation">
      <Link to="/home" className="mb-6 flex items-start gap-2 px-2" onClick={() => setOpen(false)}>
        <span className="mt-0.5 rounded-xl bg-primary p-2 text-primary-foreground">
          <Waves className="h-4 w-4" />
        </span>
        <span className="text-sm font-bold leading-tight text-navy">
          Multilingual Speech
          <br />
          Translation System
        </span>
      </Link>

      {NAV.map((item) => {
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active
                ? "bg-primary text-primary-foreground shadow-soft"
                : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
            )}
          >
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </Link>
        );
      })}

      <div className="mt-auto space-y-1">
        <Link
          to="/how-it-works"
          onClick={() => setOpen(false)}
          className="block rounded-xl px-3 py-2 text-xs text-muted-foreground hover:text-primary"
        >
          How it works
        </Link>
        <Link
          to="/use-cases"
          onClick={() => setOpen(false)}
          className="block rounded-xl px-3 py-2 text-xs text-muted-foreground hover:text-primary"
        >
          Real-world use cases
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" aria-hidden /> Logout
        </button>
      </div>
    </nav>
  );

  return (
    <div className="surface-aurora min-h-screen">
      <div className="mx-auto flex max-w-[110rem]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-sidebar/80 backdrop-blur lg:block">
          {sidebar}
        </aside>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-navy/40"
              onClick={() => setOpen(false)}
            />
            <div className="absolute left-0 top-0 h-full w-72 bg-sidebar shadow-soft">
              <div className="flex justify-end p-2">
                <Button size="icon" variant="ghost" onClick={() => setOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              {sidebar}
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/70 px-4 py-3 backdrop-blur md:px-8">
            <Button
              size="icon"
              variant="ghost"
              className="lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold text-navy md:text-xl">{title}</h1>
              {description && (
                <p className="truncate text-xs text-muted-foreground">{description}</p>
              )}
            </div>
            <Link
              to="/history"
              className="hidden rounded-full p-2 text-muted-foreground hover:bg-secondary sm:block"
              title="Conversation history"
              aria-label="Conversation history"
            >
              <History className="h-5 w-5" />
            </Link>
            <Link
              to="/settings"
              className="rounded-full p-2 text-muted-foreground hover:bg-secondary"
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5" />
            </Link>
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-full border border-border bg-card px-2 py-1.5 hover:bg-secondary"
              title="Profile"
            >
              {activeAvatar || user?.avatar ? (
                <img
                  src={AVATAR_SOURCES[activeAvatar?.base ?? user?.avatar ?? "girl"]}
                  alt=""
                  width={1024}
                  height={1024}
                  loading="lazy"
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <User className="h-5 w-5 text-muted-foreground" />
              )}
              <span className="hidden max-w-28 truncate text-sm font-medium text-navy sm:inline">
                {user?.displayName ?? "Guest"}
              </span>
            </Link>
          </header>

          <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
