import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Home, NotebookPen, Network, Search, Settings, UserRound, LogOut } from "lucide-react";

import { Wordmark } from "./Logo";
import { supabase } from "@/integrations/supabase/client";

const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/notes", label: "Notes", icon: NotebookPen },
  { to: "/graph", label: "Graph", icon: Network },
  { to: "/search", label: "Search", icon: Search },
] as const;

const FOOT = [
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/account", label: "Account", icon: UserRound },
] as const;

export function AppShell({
  children,
  bleed = false,
}: {
  children: ReactNode;
  bleed?: boolean;
}) {
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="flex min-h-[100svh] flex-col bg-background md:flex-row">
      <aside className="sticky top-0 z-30 flex shrink-0 items-center gap-2 border-b border-sidebar-border bg-sidebar px-4 py-3 md:h-[100svh] md:w-60 md:flex-col md:items-stretch md:gap-1 md:border-b-0 md:border-r md:px-4 md:py-6">
        <Link to="/home" className="mr-3 md:mb-8 md:mr-0 md:px-2">
          <Wordmark />
        </Link>

        <nav className="flex flex-1 items-center gap-1 overflow-x-auto md:flex-col md:items-stretch md:overflow-visible">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-sidebar-foreground"
            >
              <item.icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="hidden gap-1 md:flex md:flex-col">
          {FOOT.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-sidebar-foreground"
            >
              <item.icon className="size-4" />
              <span>{item.label}</span>
            </Link>
          ))}
          <button
            onClick={signOut}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-sidebar-foreground"
          >
            <LogOut className="size-4" />
            <span>Sign out</span>
          </button>
        </div>

        <div className="flex gap-1 md:hidden">
          {FOOT.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-label={item.label}
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
              className="rounded-lg p-2 text-muted-foreground"
            >
              <item.icon className="size-4" />
            </Link>
          ))}
        </div>
      </aside>

      <main className={bleed ? "flex-1 overflow-hidden" : "flex-1 px-5 py-8 md:px-10 md:py-12"}>
        {children}
      </main>
    </div>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex h-full min-h-[50vh] flex-col items-center justify-center text-center">
      <div className="relative mb-8 size-20">
        <span className="absolute left-1/2 top-0 size-3 -translate-x-1/2 rounded-full bg-primary animate-pulse-soft" />
        <span className="absolute bottom-2 left-1 size-2 rounded-full bg-primary/60" />
        <span className="absolute bottom-4 right-0 size-1.5 rounded-full bg-primary/40" />
        <span className="absolute inset-0 rounded-full border border-border" />
      </div>
      <h2 className="font-display text-3xl text-foreground">{title}</h2>
      <p className="mt-3 max-w-sm text-sm text-muted-foreground">{body}</p>
      <button
        onClick={onAction}
        className="mt-7 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        {actionLabel}
      </button>
    </div>
  );
}
