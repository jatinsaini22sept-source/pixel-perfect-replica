import { supabase } from "@/integrations/supabase/client";
import { extractConcepts, findSuggestions, pairKey, type NoteLike, type Suggestion } from "./concepts";

export type Note = {
  id: string;
  user_id: string;
  title: string;
  content: string;
  favorite: boolean;
  archived: boolean;
  created_at: string;
  updated_at: string;
};

export type Concept = { id: string; name: string };

export type Connection = {
  id: string;
  source_note_id: string;
  target_note_id: string;
  connection_type: string;
  reason: string | null;
  created_at: string;
};

export type Workspace = {
  notes: Note[];
  concepts: Concept[];
  /** note id -> concept names */
  noteConcepts: Map<string, string[]>;
  /** concept name -> note ids */
  conceptNotes: Map<string, string[]>;
  connections: Connection[];
};

export async function fetchWorkspace(): Promise<Workspace> {
  const [notesRes, conceptsRes, linksRes, connRes] = await Promise.all([
    supabase.from("notes").select("*").order("updated_at", { ascending: false }),
    supabase.from("concepts").select("id,name").order("name"),
    supabase.from("note_concepts").select("note_id,concept_id"),
    supabase.from("connections").select("*"),
  ]);

  const error = notesRes.error ?? conceptsRes.error ?? linksRes.error ?? connRes.error;
  if (error) throw error;

  const concepts = (conceptsRes.data ?? []) as Concept[];
  const byId = new Map(concepts.map((c) => [c.id, c.name]));
  const noteConcepts = new Map<string, string[]>();
  const conceptNotes = new Map<string, string[]>();

  for (const link of linksRes.data ?? []) {
    const name = byId.get(link.concept_id);
    if (!name) continue;
    if (!noteConcepts.has(link.note_id)) noteConcepts.set(link.note_id, []);
    noteConcepts.get(link.note_id)!.push(name);
    if (!conceptNotes.has(name)) conceptNotes.set(name, []);
    conceptNotes.get(name)!.push(link.note_id);
  }

  return {
    notes: (notesRes.data ?? []) as Note[],
    concepts,
    noteConcepts,
    conceptNotes,
    connections: (connRes.data ?? []) as Connection[],
  };
}

export async function createNote(
  userId: string,
  input: { title?: string; content?: string } = {},
): Promise<Note> {
  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: userId,
      title: input.title?.trim() || "Untitled thought",
      content: input.content ?? "",
    })
    .select("*")
    .single();
  if (error) throw error;
  const note = data as Note;
  await syncConcepts(userId, note);
  return note;
}

export async function updateNote(
  userId: string,
  id: string,
  patch: Partial<Pick<Note, "title" | "content" | "favorite" | "archived">>,
): Promise<Note> {
  const { data, error } = await supabase
    .from("notes")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  const note = data as Note;
  if (patch.title !== undefined || patch.content !== undefined) {
    await syncConcepts(userId, note);
  }
  return note;
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await supabase.from("notes").delete().eq("id", id);
  if (error) throw error;
}

/** Extract concepts for a note and reconcile the note <-> concept links. */
export async function syncConcepts(userId: string, note: Note): Promise<string[]> {
  const extracted = extractConcepts(note.title, note.content);
  const names = extracted.map((c) => c.name);

  if (names.length > 0) {
    const { error: upsertError } = await supabase
      .from("concepts")
      .upsert(
        names.map((name) => ({ user_id: userId, name })),
        { onConflict: "user_id,name", ignoreDuplicates: true },
      );
    if (upsertError) throw upsertError;
  }

  const { data: rows, error: readError } = await supabase
    .from("concepts")
    .select("id,name")
    .in("name", names.length > 0 ? names : ["__none__"]);
  if (readError) throw readError;

  const ids = (rows ?? []).map((row) => row.id);

  const { error: clearError } = await supabase
    .from("note_concepts")
    .delete()
    .eq("note_id", note.id);
  if (clearError) throw clearError;

  if (ids.length > 0) {
    const { error: linkError } = await supabase.from("note_concepts").insert(
      ids.map((concept_id) => ({ user_id: userId, note_id: note.id, concept_id })),
    );
    if (linkError) throw linkError;
  }

  // drop concepts that no longer belong to any note
  await pruneOrphanConcepts();
  return names;
}

async function pruneOrphanConcepts(): Promise<void> {
  const [{ data: concepts }, { data: links }] = await Promise.all([
    supabase.from("concepts").select("id"),
    supabase.from("note_concepts").select("concept_id"),
  ]);
  const used = new Set((links ?? []).map((l) => l.concept_id));
  const orphans = (concepts ?? []).map((c) => c.id).filter((id) => !used.has(id));
  if (orphans.length > 0) await supabase.from("concepts").delete().in("id", orphans);
}

export async function acceptConnection(
  userId: string,
  suggestion: Suggestion,
): Promise<void> {
  const { error } = await supabase.from("connections").insert({
    user_id: userId,
    source_note_id: suggestion.sourceId,
    target_note_id: suggestion.targetId,
    connection_type: suggestion.sharedConcepts[0] ?? "related",
    reason: suggestion.reason,
  });
  if (error && error.code !== "23505") throw error;
}

export async function removeConnection(id: string): Promise<void> {
  const { error } = await supabase.from("connections").delete().eq("id", id);
  if (error) throw error;
}

/* ---- dismissed suggestions (local to the browser, no schema needed) ---- */

function dismissKey(userId: string): string {
  return `kovi:dismissed:${userId}`;
}

export function readDismissed(userId: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(dismissKey(userId));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function dismissSuggestion(userId: string, a: string, b: string): void {
  const set = readDismissed(userId);
  set.add(pairKey(a, b));
  window.localStorage.setItem(dismissKey(userId), JSON.stringify([...set]));
}

/** Suggestions for the workspace, excluding accepted and dismissed pairs. */
export function workspaceSuggestions(userId: string, workspace: Workspace): Suggestion[] {
  const taken = new Set<string>(readDismissed(userId));
  for (const c of workspace.connections) taken.add(pairKey(c.source_note_id, c.target_note_id));

  const notes: NoteLike[] = workspace.notes
    .filter((n) => !n.archived)
    .map((n) => ({
      id: n.id,
      title: n.title,
      content: n.content,
      concepts: workspace.noteConcepts.get(n.id) ?? [],
    }));

  return findSuggestions(notes, taken);
}

export async function markOnboarded(userId: string): Promise<void> {
  await supabase.from("profiles").upsert({ id: userId, onboarded: true }, { onConflict: "id" });
}

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,display_name,onboarded")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
