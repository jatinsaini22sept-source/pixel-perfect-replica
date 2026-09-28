import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { KnowledgeGraph } from "@/components/graph/KnowledgeGraph";
import type { KoviGraphData, KoviNode } from "@/components/graph/graph-types";
import { Wordmark } from "@/components/kovi/Logo";
import { demoUniverse, DEMO_HUBS } from "@/lib/demo-universe";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Example universe — KOVI" },
      {
        name: "description",
        content:
          "Explore a sample knowledge universe: 150+ concepts, connected the way a mind connects them.",
      },
      { property: "og:title", content: "Explore the KOVI example universe" },
      {
        property: "og:description",
        content: "A living map of connected concepts you can zoom, drag and follow.",
      },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const graph = useMemo<KoviGraphData>(() => {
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
  }, []);

  const [selected, setSelected] = useState<KoviNode | null>(null);
  const [query, setQuery] = useState("");

  const neighbours = useMemo(() => {
    if (!selected) return [];
    const out = new Set<string>();
    for (const link of graph.links) {
      const s = typeof link.source === "string" ? link.source : link.source.id;
      const t = typeof link.target === "string" ? link.target : link.target.id;
      if (s === selected.id) out.add(t);
      if (t === selected.id) out.add(s);
    }
    return [...out];
  }, [graph.links, selected]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return graph.nodes.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 8);
  }, [graph.nodes, query]);

  return (
    <div className="relative flex h-[100svh] flex-col bg-background">
      <header className="z-20 flex items-center justify-between border-b border-border/60 px-5 py-4">
        <Link to="/">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-3">
          <p className="hidden text-sm text-muted-foreground sm:block">Example universe</p>
          <Link
            to="/auth"
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Build mine
          </Link>
        </div>
      </header>

      <div className="relative flex-1">
        <KnowledgeGraph
          data={graph}
          labelMode="hover"
          selectedId={selected?.id ?? null}
          onSelect={setSelected}
          className="absolute inset-0"
        />

        <div className="pointer-events-none absolute inset-0 vignette" />

        <div className="pointer-events-auto absolute left-4 top-4 w-full max-w-xs">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a concept…"
            className="w-full rounded-full border border-border bg-background/80 px-4 py-2.5 text-sm text-foreground outline-none backdrop-blur placeholder:text-muted-foreground focus:border-primary"
          />
          {matches.length > 0 ? (
            <ul className="mt-2 overflow-hidden rounded-xl border border-border bg-popover/95 backdrop-blur">
              {matches.map((node) => (
                <li key={node.id}>
                  <button
                    onClick={() => {
                      setSelected(node);
                      setQuery("");
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-popover-foreground hover:bg-accent"
                  >
                    {node.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {!query ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_HUBS.slice(0, 6).map((hub) => (
                <button
                  key={hub}
                  onClick={() => setSelected(graph.nodes.find((n) => n.id === hub) ?? null)}
                  className="rounded-full border border-border bg-background/70 px-2.5 py-1 text-xs text-muted-foreground backdrop-blur transition-colors hover:text-foreground"
                >
                  {hub}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {selected ? (
          <aside className="pointer-events-auto absolute inset-x-4 bottom-4 panel animate-rise p-5 sm:inset-x-auto sm:right-4 sm:top-4 sm:w-80 sm:bottom-auto">
            <p className="text-eyebrow">Concept</p>
            <h2 className="mt-1 font-display text-2xl text-foreground">{selected.label}</h2>
            {selected.blurb ? (
              <p className="mt-2 text-sm text-muted-foreground">{selected.blurb}</p>
            ) : null}
            <p className="mt-4 text-xs text-muted-foreground">
              {neighbours.length} related {neighbours.length === 1 ? "concept" : "concepts"}
            </p>
            <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {neighbours.map((name) => (
                <button
                  key={name}
                  onClick={() => setSelected(graph.nodes.find((n) => n.id === name) ?? null)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-foreground transition-colors hover:border-primary"
                >
                  {name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setSelected(null)}
              className="mt-4 text-xs text-muted-foreground underline-offset-4 hover:underline"
            >
              Close
            </button>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
