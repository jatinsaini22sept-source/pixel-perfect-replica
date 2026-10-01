import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Star, Archive, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/kovi/AppShell";
import { NoteEditor } from "@/components/kovi/NoteEditor";
import { Suggestions } from "@/components/kovi/Suggestions";
import { useAuth } from "@/hooks/useAuth";
import { useInvalidateWorkspace, useWorkspace } from "@/hooks/useWorkspace";
import { deleteNote, updateNote } from "@/lib/kovi-api";
import { plainText } from "@/lib/markdown";

export const Route = createFileRoute("/_authenticated/notes/$noteId")({
  head: () => ({
    meta: [
      { title: "Thought — KOVI" },
      { name: "description", content: "Write, edit and connect a single thought." },
      { property: "og:title", content: "Thought — KOVI" },
      { property: "og:description", content: "One thought, and everything it touches." },
    ],
  }),
  component: NoteDetailPage,
});

function NoteDetailPage() {
  const { noteId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const invalidate = useInvalidateWorkspace();
  const { data: workspace, isLoading } = useWorkspace();

  const note = workspace?.notes.find((n) => n.id === noteId);

  const [draft, setDraft] = useState<{ title: string; content: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!note || loadedFor.current === note.id) return;
    loadedFor.current = note.id;
    setDraft({ title: note.title, content: note.content });
  }, [note]);

  // autosave
  useEffect(() => {
    if (!draft || !user || !note) return;
    if (draft.title === note.title && draft.content === note.content) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      setSaving(true);
      try {
        await updateNote(user.id, note.id, { title: draft.title.trim() || "Untitled thought", content: draft.content });
        setSavedAt(Date.now());
        await invalidate();
      } catch {
        toast.error("Couldn't save that change.");
      } finally {
        setSaving(false);
      }
    }, 800);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [draft, user, note, invalidate]);

  const connected = useMemo(() => {
    if (!workspace || !note) return [];
    const ids = new Set<string>();
    for (const connection of workspace.connections) {
      if (connection.source_note_id === note.id) ids.add(connection.target_note_id);
      if (connection.target_note_id === note.id) ids.add(connection.source_note_id);
    }
    return workspace.notes.filter((n) => ids.has(n.id));
  }, [workspace, note]);

  if (isLoading) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  if (!note || !draft) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="font-display text-3xl text-foreground">That thought isn't here</h1>
          <Link to="/notes" className="mt-4 inline-block text-sm text-primary hover:underline">
            Back to notes
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <Link
            to="/notes"
            className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Notes
          </Link>
          <div className="flex gap-1">
            <button
              aria-label="Favorite"
              onClick={async () => {
                if (!user) return;
                await updateNote(user.id, note.id, { favorite: !note.favorite });
                await invalidate();
              }}
              className={`rounded-md p-2 transition-colors ${note.favorite ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Star className="size-4" fill={note.favorite ? "currentColor" : "none"} />
            </button>
            <button
              aria-label="Archive"
              onClick={async () => {
                if (!user) return;
                await updateNote(user.id, note.id, { archived: !note.archived });
                await invalidate();
                toast.success(note.archived ? "Restored." : "Archived.");
              }}
              className="rounded-md p-2 text-muted-foreground transition-colors hover:text-foreground"
            >
              <Archive className="size-4" />
            </button>
            <button
              aria-label="Delete"
              onClick={async () => {
                await deleteNote(note.id);
                await invalidate();
                toast.success("Thought deleted.");
                navigate({ to: "/notes" });
              }}
              className="rounded-md p-2 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-8">
          <NoteEditor
            title={draft.title}
            content={draft.content}
            concepts={workspace?.noteConcepts.get(note.id) ?? []}
            saving={saving}
            savedAt={savedAt}
            onChange={(patch) => setDraft((prev) => ({ ...prev!, ...patch }))}
          />
        </div>

        <p className="mt-8 text-xs text-muted-foreground">
          Created {new Date(note.created_at).toLocaleString()} · Updated{" "}
          {new Date(note.updated_at).toLocaleString()}
        </p>

        {connected.length > 0 ? (
          <section className="mt-10 border-t border-border pt-6">
            <p className="text-eyebrow">Connected thoughts</p>
            <ul className="mt-3 space-y-2">
              {connected.map((other) => (
                <li key={other.id}>
                  <Link
                    to="/notes/$noteId"
                    params={{ noteId: other.id }}
                    className="block rounded-xl border border-border bg-surface/60 px-4 py-3 transition-colors hover:border-primary/50"
                  >
                    <p className="text-sm font-medium text-foreground">{other.title}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {plainText(other.content, 100)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {user && workspace ? (
          <div className="mt-10">
            <Suggestions userId={user.id} workspace={workspace} limit={2} />
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
