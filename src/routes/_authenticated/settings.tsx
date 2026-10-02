import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/kovi/AppShell";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Settings — KOVI" },
      { name: "description", content: "Adjust how KOVI looks." },
      { property: "og:title", content: "Settings — KOVI" },
      { property: "og:description", content: "Appearance settings." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTheme(localStorage.getItem("kovi:theme") === "light" ? "light" : "dark");
  }, []);

  function apply(next: "dark" | "light") {
    setTheme(next);
    localStorage.setItem("kovi:theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <p className="text-eyebrow">Settings</p>
        <h1 className="text-section mt-3 text-foreground">Appearance</h1>
        <div className="mt-8 grid grid-cols-2 gap-3">
          {(["dark", "light"] as const).map((t) => (
            <button
              key={t}
              onClick={() => apply(t)}
              className={`rounded-2xl border p-5 text-left capitalize transition-colors ${
                theme === t ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
              }`}
            >
              <p className="font-medium text-foreground">{t}</p>
              <p className="mt-1 text-xs normal-case text-muted-foreground">
                {t === "dark" ? "Best for the graph." : "Bright and paper-like."}
              </p>
            </button>
          ))}
        </div>
        <div className="mt-10">
          <Link to="/demo" className="text-sm text-primary hover:underline">Explore Example Universe</Link>
        </div>
      </div>
    </AppShell>
  );
}
