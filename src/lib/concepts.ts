/**
 * Deterministic, local concept extraction + relationship scoring.
 * Works with no external API. A model-backed extractor can be layered on later
 * behind `extractConcepts`, but the app never depends on one.
 */

const STOPWORDS = new Set(
  `a about above after again against all am an and any are aren't as at be because been before being below between both but by can cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have haven't having he her here hers herself him himself his how i i'm i've if in into is isn't it it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own same shan't she should shouldn't so some such than that that's the their theirs them themselves then there these they this those through to too under until up very was wasn't we were weren't what when where which while who whom why with won't would wouldn't you your yours yourself yourselves just really thing things want wants wanted like get got make makes made also maybe something someone every much many lot need needs going able even still around often always never today tomorrow yesterday`.split(
    /\s+/,
  ),
);

/** Canonical concepts KOVI recognises, each with its trigger vocabulary. */
const CONCEPT_LEXICON: Array<{ name: string; terms: string[] }> = [
  { name: "AI", terms: ["ai", "artificial intelligence", "machine learning", "ml", "llm", "model", "neural", "gpt", "agent"] },
  { name: "Programming", terms: ["programming", "code", "coding", "developer", "software", "c++", "python", "javascript", "typescript", "rust", "compiler", "algorithm"] },
  { name: "Startups", terms: ["startup", "startups", "founder", "founding", "venture", "company", "saas", "bootstrap", "pitch"] },
  { name: "Automation", terms: ["automation", "automate", "automating", "workflow", "repetitive", "script", "pipeline", "manual work"] },
  { name: "Small Business", terms: ["small business", "small businesses", "shop", "local business", "smb", "freelance", "client work"] },
  { name: "Product Building", terms: ["product", "build", "building", "ship", "shipping", "prototype", "mvp", "design system", "feature"] },
  { name: "Learning", terms: ["learn", "learning", "study", "studying", "course", "practice", "skill", "understand", "teach"] },
  { name: "Attention", terms: ["attention", "focus", "focused", "distraction", "distracted", "deep work", "concentration"] },
  { name: "Information", terms: ["information", "content", "feed", "news", "overload", "data", "noise"] },
  { name: "Technology", terms: ["technology", "tech", "internet", "computer", "hardware", "device", "digital"] },
  { name: "Psychology", terms: ["psychology", "mind", "behaviour", "behavior", "emotion", "motivation", "habit", "bias"] },
  { name: "Philosophy", terms: ["philosophy", "meaning", "ethics", "truth", "existence", "stoic", "consciousness"] },
  { name: "Creativity", terms: ["creative", "creativity", "imagination", "art", "design", "craft", "aesthetic", "music", "writing"] },
  { name: "Books", terms: ["book", "books", "reading", "read", "author", "novel", "essay"] },
  { name: "Ideas", terms: ["idea", "ideas", "thought", "thoughts", "insight", "notion", "concept"] },
  { name: "Future", terms: ["future", "someday", "long term", "years from now", "vision", "ahead", "eventually"] },
  { name: "Work", terms: ["work", "job", "career", "team", "office", "manager", "employment"] },
  { name: "Health", terms: ["health", "sleep", "exercise", "running", "diet", "energy", "body", "walk"] },
  { name: "Money", terms: ["money", "revenue", "pricing", "profit", "cost", "salary", "invest", "finance"] },
  { name: "Systems", terms: ["system", "systems", "process", "structure", "framework", "organize", "organise", "method"] },
  { name: "Memory", terms: ["memory", "remember", "forget", "recall", "notes", "journal"] },
  { name: "People", terms: ["people", "friend", "friends", "family", "community", "relationship", "conversation"] },
  { name: "Cities", terms: ["city", "cities", "travel", "place", "move to", "neighbourhood", "neighborhood"] },
  { name: "Language", terms: ["language", "words", "writing", "write", "translate", "speak"] },
  { name: "Science", terms: ["science", "physics", "biology", "chemistry", "experiment", "research"] },
  { name: "Time", terms: ["time", "schedule", "deadline", "hours", "slow down", "morning", "routine"] },
  { name: "Curiosity", terms: ["curious", "curiosity", "wonder", "question", "explore", "why do"] },
  { name: "Risk", terms: ["risk", "fear", "uncertain", "uncertainty", "fail", "failure", "safe"] },
];

export type ExtractedConcept = { name: string; weight: number };

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[^\p{L}\p{N}+#'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function titleCase(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Words that repeat meaningfully and aren't already covered by the lexicon. */
function salientTerms(text: string, taken: Set<string>): ExtractedConcept[] {
  const counts = new Map<string, number>();
  for (const raw of normalize(text).split(" ")) {
    const word = raw.replace(/^'+|'+$/g, "");
    if (word.length < 4 || STOPWORDS.has(word) || /^\d+$/.test(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([word]) => !taken.has(titleCase(word)))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([word, count]) => ({ name: titleCase(word), weight: Math.min(1, 0.35 + count * 0.15) }));
}

export function extractConcepts(title: string, content: string, max = 6): ExtractedConcept[] {
  const haystack = normalize(`${title} ${title} ${content}`);
  if (!haystack) return [];

  const found: ExtractedConcept[] = [];
  for (const entry of CONCEPT_LEXICON) {
    let hits = 0;
    for (const term of entry.terms) {
      const pattern =
        term.includes(" ") || /[+#]/.test(term)
          ? new RegExp(term.replace(/[+]/g, "\\+").replace(/\s+/g, "\\s+"), "g")
          : new RegExp(`\\b${term}\\b`, "g");
      hits += (haystack.match(pattern) ?? []).length;
    }
    if (hits > 0) found.push({ name: entry.name, weight: Math.min(1, 0.4 + hits * 0.2) });
  }

  found.sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
  const taken = new Set(found.map((c) => c.name));
  const result = [...found];
  if (result.length < max) result.push(...salientTerms(content || title, taken));
  return result.slice(0, max);
}

export type NoteLike = {
  id: string;
  title: string;
  content: string;
  concepts: string[];
};

export type Suggestion = {
  sourceId: string;
  targetId: string;
  sharedConcepts: string[];
  score: number;
  reason: string;
};

function tokenSet(note: NoteLike): Set<string> {
  return new Set(
    normalize(`${note.title} ${note.content}`)
      .split(" ")
      .filter((w) => w.length > 3 && !STOPWORDS.has(w)),
  );
}

function phrase(list: string[]): string {
  if (list.length === 1) return list[0]!;
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

export function buildReason(a: NoteLike, b: NoteLike, shared: string[]): string {
  if (shared.length === 0) {
    return "These thoughts use strikingly similar language, even though they name different subjects.";
  }
  const topic = phrase(shared.slice(0, 3).map((s) => s.toLowerCase()));
  return `These thoughts appear related through your interest in ${topic}.`;
}

/**
 * Score note pairs by shared concepts + language overlap.
 * Pure function: no network, fully deterministic.
 */
export function findSuggestions(
  notes: NoteLike[],
  existingPairs: Set<string>,
  limit = 6,
): Suggestion[] {
  const tokens = new Map(notes.map((n) => [n.id, tokenSet(n)] as const));
  const out: Suggestion[] = [];

  for (let i = 0; i < notes.length; i++) {
    for (let j = i + 1; j < notes.length; j++) {
      const a = notes[i]!;
      const b = notes[j]!;
      if (existingPairs.has(pairKey(a.id, b.id))) continue;

      const shared = a.concepts.filter((c) => b.concepts.includes(c));
      const ta = tokens.get(a.id)!;
      const tb = tokens.get(b.id)!;
      let overlap = 0;
      for (const t of ta) if (tb.has(t)) overlap++;
      const union = ta.size + tb.size - overlap || 1;
      const jaccard = overlap / union;

      const score = shared.length * 0.3 + jaccard * 1.2;
      if (shared.length === 0 && jaccard < 0.12) continue;
      if (score < 0.25) continue;

      out.push({
        sourceId: a.id,
        targetId: b.id,
        sharedConcepts: shared,
        score: Math.min(1, score),
        reason: buildReason(a, b, shared),
      });
    }
  }

  return out.sort((x, y) => y.score - x.score).slice(0, limit);
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

/** Concepts related to a query term, via notes that mention it. */
export function relatedConcepts(query: string, notes: NoteLike[], max = 8): string[] {
  const q = normalize(query);
  if (!q) return [];
  const scores = new Map<string, number>();
  for (const note of notes) {
    const text = normalize(`${note.title} ${note.content}`);
    const direct = text.includes(q) || note.concepts.some((c) => normalize(c).includes(q));
    if (!direct) continue;
    for (const c of note.concepts) {
      if (normalize(c) === q) continue;
      scores.set(c, (scores.get(c) ?? 0) + 1);
    }
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([name]) => name);
}
