import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { AppShell } from "@/components/kovi/AppShell";
import { useWorkspace } from "@/hooks/useWorkspace";
import { relatedConcepts } from "@/lib/concepts";
import { plainText } from "@/lib/markdown";

export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({
    meta: [
      { title: "Search — KOVI" },
      { name: "description", content: "Search your thoughts and the ideas around them." },
      { property: "og:title", content: "Search — KOVI" },
      { property: "og:description", content: "Find a thought, and what it connects to." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { data: ws } = useWorkspace();
  const [q, setQ] = useState("");

  const result = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!ws || !query) return null;
    const noteLikes = ws.notes.map((n) => ({ ...n, concepts: ws.noteConcepts.get(n.id) ?? [] }));
    const matches = noteLikes.filter(
      (n) =>
        n.title.toLowerCase().includes(query) ||
        n.content.toLowerCase().includes(query) ||
        n.concepts.some((c) => c.toLowerCase().includes(query)),
    );
    const matchIds = new Set(matches.map((m) => m.id));
    const related = relatedConcepts(query, noteLikes, 10);
    const connectedIds = new Set<string>();
    for (const c of ws.connections) {
      if (matchIds.has(c.source_note_id) && !matchIds.has(c.target_note_id)) connectedIds.add(c.target_note_id);
      if (matchIds.has(c.target_note_id) && !matchIds.has(c.source_note_id)) connectedIds.add(c.source_note_id);
    }
    for (const c of related)
      for (const id of ws.conceptNotes.get(c) ?? []) if (!matchIds.has(id)) connectedIds.add(id);
    const connected = noteLikes.filter((n) => connectedIds.has(n.id)).slice(0, 8);
    return { matches, related, connected };
  }, [q, ws]);

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <p className="text-eyebrow">Search</p>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a word, an idea, a concept…"
          className="mt-4 w-full border-b border-border bg-transparent pb-3 font-display text-3xl text-foreground outline-none placeholder:text-muted-foreground/60 focus:border-primary"
        />

        {!result ? (
          <p className="mt-8 text-sm text-muted-foreground">
            Search finds your notes, and the thoughts sitting right next to them.
          </p>
        ) : (
          <div className="mt-10 space-y-10">
            {result.related.length > 0 ? (
              <section>
                <p className="text-eyebrow">Related concepts</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {result.related.map((c) => (
                    <button key={c} onClick={() => setQ(c)} className="rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-sm text-foreground">
                      {c}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section>
              <p className="text-eyebrow">Notes · {result.matches.length}</p>
              {result.matches.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">No thoughts mention that yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {result.matches.map((n) => <Row key={n.id} id={n.id} title={n.title} content={n.content} />)}
                </ul>
              )}
            </section>

            {result.connected.length > 0 ? (
              <section>
                <p className="text-eyebrow">Connected thoughts</p>
                <ul className="mt-3 space-y-2">
                  {result.connected.map((n) => <Row key={n.id} id={n.id} title={n.title} content={n.content} />)}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function Row({ id, title, content }: { id: string; title: string; content: string }) {
  return (
    <li>
      <Link to="/notes/$noteId" params={{ noteId: id }} className="block rounded-xl border border-border bg-surface/60 px-5 py-4 transition-colors hover:border-primary/50">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{plainText(content, 120)}</p>
      </Link>
    </li>
  );
}
