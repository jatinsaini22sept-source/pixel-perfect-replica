import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { X } from "lucide-react";

import { AppShell, EmptyState } from "@/components/kovi/AppShell";
import { KnowledgeGraph } from "@/components/graph/KnowledgeGraph";
import type { KoviGraphData, KoviLink, KoviNode } from "@/components/graph/graph-types";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { Workspace } from "@/lib/kovi-api";
import { plainText } from "@/lib/markdown";

export const Route = createFileRoute("/_authenticated/graph")({
  head: () => ({
    meta: [
      { title: "Your graph — KOVI" },
      { name: "description", content: "A living map of your thoughts and the concepts between them." },
      { property: "og:title", content: "Your graph — KOVI" },
      { property: "og:description", content: "See how your thoughts connect." },
    ],
  }),
  component: GraphPage,
});

function buildGraph(ws: Workspace): KoviGraphData {
  const notes = ws.notes.filter((n) => !n.archived);
  const live = new Set(notes.map((n) => n.id));
  const nodes: KoviNode[] = [];
  const links: KoviLink[] = [];
  const conceptSet = new Set<string>();

  for (const note of notes) {
    nodes.push({ id: `n:${note.id}`, label: note.title, kind: "note", size: 5, meta: { noteId: note.id } });
    for (const c of ws.noteConcepts.get(note.id) ?? []) {
      conceptSet.add(c);
      links.push({ source: `n:${note.id}`, target: `c:${c}`, kind: "note-concept" });
    }
  }
  for (const c of conceptSet) {
    const count = (ws.conceptNotes.get(c) ?? []).filter((id) => live.has(id)).length;
    nodes.push({ id: `c:${c}`, label: c, kind: "concept", size: 3 + Math.min(count, 6) });
  }
  for (const conn of ws.connections) {
    if (live.has(conn.source_note_id) && live.has(conn.target_note_id))
      links.push({ source: `n:${conn.source_note_id}`, target: `n:${conn.target_note_id}`, kind: "note-note", strength: 1 });
  }
  // concept–concept co-occurrence
  const seen = new Set<string>();
  for (const note of notes) {
    const cs = ws.noteConcepts.get(note.id) ?? [];
    for (let i = 0; i < cs.length; i++)
      for (let j = i + 1; j < cs.length; j++) {
        const k = [cs[i], cs[j]].sort().join("|");
        if (seen.has(k)) continue;
        seen.add(k);
        links.push({ source: `c:${cs[i]}`, target: `c:${cs[j]}`, kind: "concept-concept", strength: 0.3 });
      }
  }
  return { nodes, links };
}

function GraphPage() {
  const navigate = useNavigate();
  const { data: workspace, isLoading } = useWorkspace();
  const [selected, setSelected] = useState<KoviNode | null>(null);
  const [query, setQuery] = useState("");

  const data = useMemo(() => (workspace ? buildGraph(workspace) : { nodes: [], links: [] }), [workspace]);

  const highlightIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return undefined;
    return data.nodes.filter((n) => n.label.toLowerCase().includes(q)).map((n) => n.id);
  }, [query, data]);

  if (isLoading) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">Loading your universe…</p>
      </AppShell>
    );
  }

  if (!workspace || data.nodes.length === 0) {
    return (
      <AppShell>
        <EmptyState
          title="Your universe is empty."
          body="Write a thought and it becomes the first point of light."
          actionLabel="Create Thought"
          onAction={() => navigate({ to: "/home" })}
        />
        <div className="text-center">
          <Link to="/demo" className="text-sm text-primary hover:underline">
            Explore Example Universe
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell bleed>
      <div className="relative h-[calc(100svh-61px)] md:h-[100svh]" style={{ background: "var(--graph-bg)" }}>
        <KnowledgeGraph
          data={data}
          selectedId={selected?.id ?? null}
          highlightIds={highlightIds}
          onSelect={setSelected}
          labelMode="all"
          zoomOnSelect
          className="absolute inset-0"
        />

        <div className="absolute left-4 right-4 top-4 flex flex-wrap items-center gap-2 md:left-6 md:right-auto">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find in your graph…"
            className="w-full rounded-full border border-border bg-surface/80 px-4 py-2 text-sm text-foreground outline-none backdrop-blur placeholder:text-muted-foreground focus:border-primary md:w-72"
          />
          <Link to="/demo" className="rounded-full border border-border bg-surface/70 px-3 py-2 text-xs text-muted-foreground backdrop-blur hover:text-foreground">
            Explore Example Universe
          </Link>
        </div>

        {selected ? (
          <SidePanel node={selected} workspace={workspace} onClose={() => setSelected(null)} onPick={setSelected} data={data} />
        ) : null}
      </div>
    </AppShell>
  );
}

function SidePanel({
  node,
  workspace,
  data,
  onClose,
  onPick,
}: {
  node: KoviNode;
  workspace: Workspace;
  data: KoviGraphData;
  onClose: () => void;
  onPick: (n: KoviNode) => void;
}) {
  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const isNote = node.kind === "note";
  const noteId = isNote ? node.id.slice(2) : null;
  const note = noteId ? workspace.notes.find((n) => n.id === noteId) : null;
  const conceptName = !isNote ? node.id.slice(2) : null;

  const connectedNotes = note
    ? workspace.connections
        .filter((c) => c.source_note_id === note.id || c.target_note_id === note.id)
        .map((c) => (c.source_note_id === note.id ? c.target_note_id : c.source_note_id))
        .map((id) => workspace.notes.find((n) => n.id === id))
        .filter(Boolean)
    : [];

  const conceptNotes = conceptName
    ? (workspace.conceptNotes.get(conceptName) ?? []).map((id) => workspace.notes.find((n) => n.id === id)).filter(Boolean)
    : [];
  const related = conceptName
    ? [...new Set(conceptNotes.flatMap((n) => workspace.noteConcepts.get(n!.id) ?? []))].filter((c) => c !== conceptName)
    : [];

  return (
    <aside className="panel animate-rise absolute inset-x-0 bottom-0 max-h-[60svh] overflow-y-auto rounded-b-none p-6 md:inset-x-auto md:bottom-6 md:right-6 md:top-6 md:max-h-none md:w-96 md:rounded-b-2xl">
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
        <X className="size-4" />
      </button>
      <p className="text-eyebrow">{isNote ? "Thought" : "Concept"}</p>
      <h2 className="mt-2 pr-6 font-display text-2xl text-foreground">{node.label}</h2>

      {note ? (
        <>
          <p className="mt-3 text-sm text-muted-foreground">{plainText(note.content, 220) || "Empty thought"}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {(workspace.noteConcepts.get(note.id) ?? []).map((c) => (
              <button key={c} onClick={() => byId.get(`c:${c}`) && onPick(byId.get(`c:${c}`)!)} className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 text-xs text-foreground">
                {c}
              </button>
            ))}
          </div>
          {connectedNotes.length > 0 ? (
            <div className="mt-5">
              <p className="text-eyebrow">Connected thoughts</p>
              <ul className="mt-2 space-y-1">
                {connectedNotes.map((n) => (
                  <li key={n!.id}>
                    <button onClick={() => byId.get(`n:${n!.id}`) && onPick(byId.get(`n:${n!.id}`)!)} className="text-left text-sm text-foreground hover:text-primary">
                      {n!.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="mt-5 text-xs text-muted-foreground">
            Created {new Date(note.created_at).toLocaleDateString()} · Updated {new Date(note.updated_at).toLocaleDateString()}
          </p>
          <Link to="/notes/$noteId" params={{ noteId: note.id }} className="mt-5 inline-block rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
            Open Note
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            Appears in {conceptNotes.length} {conceptNotes.length === 1 ? "thought" : "thoughts"}
          </p>
          {related.length > 0 ? (
            <div className="mt-4">
              <p className="text-eyebrow">Related concepts</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {related.map((c) => (
                  <button key={c} onClick={() => byId.get(`c:${c}`) && onPick(byId.get(`c:${c}`)!)} className="rounded-full border border-border px-2.5 py-0.5 text-xs text-foreground hover:border-primary/50">
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <ul className="mt-5 space-y-2">
            {conceptNotes.map((n) => (
              <li key={n!.id}>
                <Link to="/notes/$noteId" params={{ noteId: n!.id }} className="block rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:border-primary/50">
                  {n!.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
