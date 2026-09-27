import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { KnowledgeGraph } from "@/components/graph/KnowledgeGraph";
import type { KoviGraphData, KoviNode } from "@/components/graph/graph-types";
import { CaptureDemo, ConnectDemo } from "@/components/kovi/LandingSections";
import { SiteHeader } from "@/components/kovi/SiteHeader";
import { Wordmark } from "@/components/kovi/Logo";
import { demoUniverse } from "@/lib/demo-universe";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KOVI — Your thoughts are more connected than you think" },
      {
        name: "description",
        content:
          "KOVI turns scattered notes into a living map of your ideas. Write a thought, and watch the connections appear.",
      },
      { property: "og:title", content: "KOVI — See where your thoughts lead" },
      {
        property: "og:description",
        content: "A note-taking app that reveals the connections between your ideas.",
      },
    ],
  }),
  component: LandingPage,
});

function toGraph(): KoviGraphData {
  const { nodes, links } = demoUniverse();
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      label: n.label,
      kind: "concept" as const,
      size: n.size,
      cluster: n.cluster,
      blurb: n.blurb,
    })),
    links: links.map((l) => ({ source: l.source, target: l.target, strength: l.strength })),
  };
}

function LandingPage() {
  const graph = useMemo(toGraph, []);
  const [selected, setSelected] = useState<KoviNode | null>(null);

  const neighbours = useMemo(() => {
    if (!selected) return [];
    const names = new Set<string>();
    for (const link of graph.links) {
      const s = typeof link.source === "string" ? link.source : link.source.id;
      const t = typeof link.target === "string" ? link.target : link.target.id;
      if (s === selected.id) names.add(t);
      if (t === selected.id) names.add(s);
    }
    return [...names].slice(0, 6);
  }, [graph.links, selected]);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative flex min-h-[100svh] items-center">
        <div className="absolute inset-0 -z-0 opacity-[0.85]">
          <KnowledgeGraph
            data={graph}
            labelMode="hubs"
            selectedId={selected?.id ?? null}
            onSelect={setSelected}
            className="h-full w-full"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 vignette" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-background to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-5 pt-24">
          <div className="pointer-events-none max-w-2xl">
            <p className="text-eyebrow animate-fade">A living map of your thinking</p>
            <h1 className="text-hero mt-5 text-foreground">
              Your thoughts are more connected than you think.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">
              KOVI turns scattered notes into a living map of your ideas.
            </p>
          </div>
          <div className="pointer-events-auto mt-9 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Start Thinking
            </Link>
            <Link
              to="/demo"
              className="rounded-full border border-border bg-background/60 px-6 py-3 text-sm font-medium text-foreground backdrop-blur transition-colors hover:bg-accent"
            >
              Explore the Universe
            </Link>
          </div>

          {selected ? (
            <div className="pointer-events-auto mt-10 max-w-sm panel animate-rise p-5">
              <p className="text-eyebrow">Concept</p>
              <h2 className="mt-1 font-display text-2xl text-foreground">{selected.label}</h2>
              {selected.blurb ? (
                <p className="mt-2 text-sm text-muted-foreground">{selected.blurb}</p>
              ) : null}
              <p className="mt-4 text-xs text-muted-foreground">Connects to</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {neighbours.map((name) => (
                  <span
                    key={name}
                    className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground"
                  >
                    {name}
                  </span>
                ))}
              </div>
              <button
                onClick={() => setSelected(null)}
                className="mt-4 text-xs text-muted-foreground underline-offset-4 hover:underline"
              >
                Close
              </button>
            </div>
          ) : (
            <p className="mt-10 max-w-xs text-xs text-muted-foreground">
              Move your cursor through the universe. Click any concept to look closer.
            </p>
          )}
        </div>
      </section>

      {/* CAPTURE */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-eyebrow">Capture</p>
            <h2 className="text-section mt-4 text-foreground">Start with a thought.</h2>
            <p className="mt-5 max-w-md text-muted-foreground">
              No folders to choose. No template to fill in. Write the sentence that's in your head,
              and KOVI quietly works out what it's about.
            </p>
          </div>
          <CaptureDemo />
        </div>
      </section>

      {/* CONNECT */}
      <section className="border-y border-border/60 bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 py-28">
          <p className="text-eyebrow">Connect</p>
          <h2 className="text-section mt-4 max-w-2xl text-foreground">
            Then watch your thoughts connect.
          </h2>
          <div className="mt-12">
            <ConnectDemo />
          </div>
        </div>
      </section>

      {/* EXPLORE */}
      <section className="mx-auto max-w-6xl px-5 py-28">
        <p className="text-eyebrow">Explore</p>
        <h2 className="text-section mt-4 max-w-2xl text-foreground">
          Explore the thinking behind your notes.
        </h2>
        <p className="mt-5 max-w-md text-muted-foreground">
          Zoom, drag, follow a thread. This is a sample universe — yours starts with one sentence.
        </p>
        <div className="mt-10 h-[520px] overflow-hidden rounded-3xl border border-border bg-surface/30 halo-glow">
          <KnowledgeGraph data={graph} labelMode="hover" className="h-full w-full" />
        </div>
        <div className="mt-6">
          <Link
            to="/demo"
            className="text-sm text-primary underline-offset-4 transition-opacity hover:opacity-80 hover:underline"
          >
            Open the full example universe →
          </Link>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden border-t border-border/60">
        <div className="pointer-events-none absolute inset-0 vignette" />
        <div className="relative mx-auto max-w-3xl px-5 py-32 text-center">
          <h2 className="text-hero text-foreground">
            Don't just store your thoughts.
            <br />
            See where they lead.
          </h2>
          <div className="mt-10 flex justify-center">
            <Link
              to="/auth"
              className="rounded-full bg-primary px-7 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Start Thinking
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Wordmark />
          <p>Your thoughts are more connected than you think.</p>
        </div>
      </footer>
    </main>
  );
}
