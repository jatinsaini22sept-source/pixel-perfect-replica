import { useMemo, useState } from "react";
import { toast } from "sonner";

import type { Suggestion } from "@/lib/concepts";
import { acceptConnection, dismissSuggestion, workspaceSuggestions, type Workspace } from "@/lib/kovi-api";
import { useInvalidateWorkspace } from "@/hooks/useWorkspace";

export function Suggestions({
  userId,
  workspace,
  limit = 3,
}: {
  userId: string;
  workspace: Workspace;
  limit?: number;
}) {
  const invalidate = useInvalidateWorkspace();
  const [hidden, setHidden] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const suggestions = useMemo(
    () => workspaceSuggestions(userId, workspace).filter((s) => !hidden.includes(key(s))),
    [userId, workspace, hidden],
  );

  const titles = useMemo(
    () => new Map(workspace.notes.map((n) => [n.id, n.title])),
    [workspace.notes],
  );

  if (suggestions.length === 0) return null;

  async function connect(suggestion: Suggestion) {
    setBusy(key(suggestion));
    try {
      await acceptConnection(userId, suggestion);
      setHidden((prev) => [...prev, key(suggestion)]);
      await invalidate();
      toast.success("Connected. Your graph just changed.");
    } catch {
      toast.error("That connection couldn't be saved.");
    } finally {
      setBusy(null);
    }
  }

  function dismiss(suggestion: Suggestion) {
    dismissSuggestion(userId, suggestion.sourceId, suggestion.targetId);
    setHidden((prev) => [...prev, key(suggestion)]);
  }

  return (
    <section className="space-y-3">
      <p className="text-eyebrow">A connection was discovered</p>
      {suggestions.slice(0, limit).map((suggestion) => (
        <article key={key(suggestion)} className="panel animate-rise p-5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
            <span className="font-medium">{titles.get(suggestion.sourceId) ?? "A thought"}</span>
            <span className="text-primary">↔</span>
            <span className="font-medium">{titles.get(suggestion.targetId) ?? "A thought"}</span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{suggestion.reason}</p>
          {suggestion.sharedConcepts.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {suggestion.sharedConcepts.map((concept) => (
                <span
                  key={concept}
                  className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs text-foreground"
                >
                  {concept}
                </span>
              ))}
            </div>
          ) : null}
          <div className="mt-5 flex gap-2">
            <button
              onClick={() => connect(suggestion)}
              disabled={busy === key(suggestion)}
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              Connect
            </button>
            <button
              onClick={() => dismiss(suggestion)}
              className="rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              Dismiss
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}

function key(suggestion: Suggestion): string {
  return `${suggestion.sourceId}:${suggestion.targetId}`;
}
