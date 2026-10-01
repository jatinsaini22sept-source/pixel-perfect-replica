import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Star, Archive, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell, EmptyState } from "@/components/kovi/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { useInvalidateWorkspace, useWorkspace } from "@/hooks/useWorkspace";
import { createNote, deleteNote, updateNote } from "@/lib/kovi-api";
import { plainText } from "@/lib/markdown";

export const Route = createFileRoute("/_authenticated/notes/")({
  head: () => ({
    meta: [
      { title: "Notes — KOVI" },
      { name: "description", content: "Every thought you've written, with the concepts inside it." },
      { property: "og:title", content: "Notes — KOVI" },
      { property: "og:description", content: "Your collected thoughts." },
    ],
  }),
  component: NotesPage,
});

type Filter = "all" | "favorites" | "archived";

function NotesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const invalidate = useInvalidateWorkspace();
  const { data: workspace, isLoading } = useWorkspace();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const notes = useMemo(() => {
    const all = workspace?.notes ?? [];
    const q = query.trim().toLowerCase();
    return all
      .filter((note) =>
        filter === "archived" ? note.archived : filter === "favorites" ? note.favorite && !note.archived : !note.archived,
      )
      .filter((note) => {
        if (!q) return true;
        const concepts = (workspace?.noteConcepts.get(note.id) ?? []).join(" ").toLowerCase();
        return (
          note.title.toLowerCase().includes(q) ||
          note.content.toLowerCase().includes(q) ||
          concepts.includes(q)
        );
      });
  }, [workspace, filter, query]);

  async function newThought() {
    if (!user) return;
    const note = await createNote(user.id);
    await invalidate();
    navigate({ to: "/notes/$noteId", params: { noteId: note.id } });
  }

  async function toggle(id: string, patch: { favorite?: boolean; archived?: boolean }) {
    if (!user) return;
    await updateNote(user.id, id, patch);
    await invalidate();
  }

  async function remove(id: string) {
    await deleteNote(id);
    await invalidate();
    toast.success("Thought deleted.");
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-eyebrow">Notes</p>
            <h1 className="text-section mt-3 text-foreground">Your thoughts</h1>
          </div>
          <button
            onClick={newThought}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            New Thought
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your notes…"
            className="min-w-48 flex-1 rounded-full border border-border bg-surface px-4 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
          />
          <div className="flex gap-1 rounded-full border border-border p-1">
            {(["all", "favorites", "archived"] as Filter[]).map((option) => (
              <button
                key={option}
                onClick={() => setFilter(option)}
                className={`rounded-full px-3 py-1.5 text-xs capitalize transition-colors ${
                  filter === option
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : notes.length === 0 && !query && filter === "all" ? (
            <EmptyState
              title="Nothing here yet."
              body="Start with whatever is on your mind."
              actionLabel="New Thought"
              onAction={newThought}
            />
          ) : notes.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No thoughts match that.
            </p>
          ) : (
            <ul className="space-y-2">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="group rounded-xl border border-border bg-surface/60 transition-colors hover:border-primary/50"
                >
                  <div className="flex items-start gap-3 p-5">
                    <Link
                      to="/notes/$noteId"
                      params={{ noteId: note.id }}
                      className="min-w-0 flex-1"
                    >
                      <p className="truncate font-medium text-foreground">{note.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {plainText(note.content, 160) || "Empty thought"}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {(workspace?.noteConcepts.get(note.id) ?? []).slice(0, 5).map((concept) => (
                          <span
                            key={concept}
                            className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            {concept}
                          </span>
                        ))}
                        <span className="text-xs text-muted-foreground/70">
                          {new Date(note.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                    </Link>
                    <div className="flex shrink-0 gap-1">
                      <button
                        aria-label="Favorite"
                        onClick={() => toggle(note.id, { favorite: !note.favorite })}
                        className={`rounded-md p-2 transition-colors ${
                          note.favorite ? "text-primary" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Star className="size-4" fill={note.favorite ? "currentColor" : "none"} />
                      </button>
                      <button
                        aria-label="Archive"
                        onClick={() => toggle(note.id, { archived: !note.archived })}
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <Archive className="size-4" />
                      </button>
                      <button
                        aria-label="Delete"
                        onClick={() => remove(note.id)}
                        className="rounded-md p-2 text-muted-foreground transition-colors hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
