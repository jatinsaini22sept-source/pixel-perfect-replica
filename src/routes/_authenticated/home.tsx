import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/kovi/AppShell";
import { Suggestions } from "@/components/kovi/Suggestions";
import { useAuth } from "@/hooks/useAuth";
import { useInvalidateWorkspace, useWorkspace } from "@/hooks/useWorkspace";
import { createNote, fetchProfile } from "@/lib/kovi-api";
import { plainText } from "@/lib/markdown";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "Home — KOVI" },
      { name: "description", content: "Capture a thought and see what it connects to." },
      { property: "og:title", content: "Home — KOVI" },
      { property: "og:description", content: "Your thinking, at a glance." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const invalidate = useInvalidateWorkspace();
  const { data: workspace, isLoading } = useWorkspace();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !workspace) return;
    if (workspace.notes.length > 0) return;
    fetchProfile(user.id).then((profile) => {
      if (profile && !profile.onboarded) navigate({ to: "/onboarding" });
    });
  }, [user, workspace, navigate]);

  async function capture() {
    if (!user || draft.trim().length < 3) return;
    setBusy(true);
    try {
      const title = draft.trim().split(/(?<=[.?!])\s|\n/)[0]!.slice(0, 80);
      const note = await createNote(user.id, { title, content: draft.trim() });
      setDraft("");
      await invalidate();
      toast.success("Thought captured.");
      navigate({ to: "/notes/$noteId", params: { noteId: note.id } });
    } catch {
      toast.error("That thought couldn't be saved.");
    } finally {
      setBusy(false);
    }
  }

  const recent = (workspace?.notes ?? []).filter((n) => !n.archived).slice(0, 5);
  const conceptCount = workspace?.concepts.length ?? 0;

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-12">
        <section>
          <p className="text-eyebrow">Write</p>
          <h1 className="text-section mt-3 text-foreground">What are you thinking about?</h1>
          <textarea
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") void capture();
            }}
            placeholder="Write a thought..."
            className="mt-6 w-full resize-none rounded-2xl border border-border bg-surface px-5 py-4 text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
          />
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={capture}
              disabled={busy || draft.trim().length < 3}
              className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Create Thought
            </button>
            <span className="text-xs text-muted-foreground">⌘ + Enter</span>
          </div>
        </section>

        {user && workspace ? (
          <Suggestions userId={user.id} workspace={workspace} />
        ) : null}

        <section>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-eyebrow">Recent thoughts</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {workspace ? `${workspace.notes.length} notes · ${conceptCount} concepts` : ""}
              </p>
            </div>
            <Link to="/notes" className="text-sm text-primary hover:underline">
              All notes
            </Link>
          </div>

          <div className="mt-5 space-y-2">
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading your universe…</p>
            ) : recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing here yet. Start with whatever is on your mind.
              </p>
            ) : (
              recent.map((note) => (
                <Link
                  key={note.id}
                  to="/notes/$noteId"
                  params={{ noteId: note.id }}
                  className="block rounded-xl border border-border bg-surface/60 px-5 py-4 transition-colors hover:border-primary/50"
                >
                  <p className="font-medium text-foreground">{note.title}</p>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                    {plainText(note.content, 120) || "Empty thought"}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(workspace?.noteConcepts.get(note.id) ?? []).slice(0, 4).map((concept) => (
                      <span
                        key={concept}
                        className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="panel-quiet flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-medium text-foreground">See how your thoughts connect</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Open the graph to follow a thread through your own notes.
            </p>
          </div>
          <Link
            to="/graph"
            className="rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent"
          >
            Open graph
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
