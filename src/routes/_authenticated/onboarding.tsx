import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Wordmark } from "@/components/kovi/Logo";
import { useAuth } from "@/hooks/useAuth";
import { createNote, markOnboarded } from "@/lib/kovi-api";
import { useInvalidateWorkspace } from "@/hooks/useWorkspace";
import { extractConcepts } from "@/lib/concepts";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Your first thought — KOVI" },
      { name: "description", content: "Write your first thought and watch it take shape." },
      { property: "og:title", content: "Your first thought — KOVI" },
      { property: "og:description", content: "Where your thinking starts." },
    ],
  }),
  component: OnboardingPage,
});

function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const invalidate = useInvalidateWorkspace();
  const [value, setValue] = useState("");
  const [stage, setStage] = useState<"write" | "forming">("write");
  const concepts = stage === "forming" ? extractConcepts("", value, 4).map((c) => c.name) : [];

  async function createThought() {
    if (!user || value.trim().length < 3) return;
    setStage("forming");
    try {
      const title = value.trim().split(/(?<=[.?!])\s|\n/)[0]!.slice(0, 80);
      await createNote(user.id, { title, content: value.trim() });
      await markOnboarded(user.id);
      await invalidate();
      window.setTimeout(() => navigate({ to: "/graph" }), 2200);
    } catch {
      setStage("write");
      toast.error("That thought couldn't be saved. Try again.");
    }
  }

  return (
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden px-5">
      <div className="pointer-events-none absolute inset-0 vignette" />
      <div className="relative w-full max-w-xl">
        <div className="mb-12 flex justify-center">
          <Wordmark />
        </div>

        {stage === "write" ? (
          <div className="animate-fade">
            <h1 className="text-center font-display text-4xl text-foreground sm:text-5xl">
              What are you thinking about?
            </h1>
            <textarea
              autoFocus
              rows={4}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Write your first thought..."
              className="mt-10 w-full resize-none rounded-2xl border border-border bg-surface px-5 py-4 text-lg leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            <div className="mt-6 flex justify-center">
              <button
                onClick={createThought}
                disabled={value.trim().length < 3}
                className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Create Thought
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <div className="relative mx-auto flex h-40 items-center justify-center">
              <span className="absolute size-4 rounded-full bg-primary halo-glow animate-pulse-soft" />
              {concepts.map((concept, i) => {
                const angle = (i / Math.max(concepts.length, 1)) * Math.PI * 2;
                return (
                  <span
                    key={concept}
                    className="absolute rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs text-foreground"
                    style={{
                      transform: `translate(${Math.cos(angle) * 110}px, ${Math.sin(angle) * 58}px)`,
                      animation: `rise 0.7s cubic-bezier(0.22,1,0.36,1) ${0.35 + i * 0.2}s both`,
                    }}
                  >
                    {concept}
                  </span>
                );
              })}
            </div>
            <h2 className="mt-6 font-display text-3xl text-foreground animate-rise">
              Your thinking starts here.
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">Taking you to your graph…</p>
          </div>
        )}
      </div>
    </main>
  );
}
