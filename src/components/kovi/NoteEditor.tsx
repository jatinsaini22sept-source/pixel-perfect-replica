import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  Link2,
  Code,
  Eye,
  PenLine,
} from "lucide-react";

import { renderMarkdown } from "@/lib/markdown";
import { extractConcepts } from "@/lib/concepts";

type Props = {
  title: string;
  content: string;
  concepts: string[];
  saving: boolean;
  savedAt: number | null;
  onChange: (patch: { title?: string; content?: string }) => void;
};

const TOOLS = [
  { icon: Heading2, label: "Heading", wrap: ["## ", ""], line: true },
  { icon: Bold, label: "Bold", wrap: ["**", "**"] },
  { icon: Italic, label: "Italic", wrap: ["*", "*"] },
  { icon: List, label: "Bullet list", wrap: ["- ", ""], line: true },
  { icon: ListOrdered, label: "Numbered list", wrap: ["1. ", ""], line: true },
  { icon: CheckSquare, label: "Checkbox", wrap: ["- [ ] ", ""], line: true },
  { icon: Link2, label: "Link", wrap: ["[", "](https://)"] },
  { icon: Code, label: "Code block", wrap: ["```\n", "\n```"] },
] as const satisfies readonly { icon: unknown; label: string; wrap: readonly [string, string]; line?: boolean }[];

export function NoteEditor({ title, content, concepts, saving, savedAt, onChange }: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const liveConcepts = useMemo(() => {
    if (concepts.length > 0) return concepts;
    return extractConcepts(title, content).map((c) => c.name);
  }, [concepts, title, content]);

  useEffect(() => {
    const area = areaRef.current;
    if (!area || preview) return;
    area.style.height = "auto";
    area.style.height = `${Math.max(area.scrollHeight, 320)}px`;
  }, [content, preview]);

  function applyTool(tool: { wrap: readonly [string, string]; line?: boolean }) {
    const area = areaRef.current;
    if (!area) return;
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selected = content.slice(start, end);
    let next: string;
    let caret: number;

    if (tool.line) {
      const lineStart = content.lastIndexOf("\n", start - 1) + 1;
      next = `${content.slice(0, lineStart)}${tool.wrap[0]}${content.slice(lineStart)}`;
      caret = start + tool.wrap[0].length;
    } else {
      next = `${content.slice(0, start)}${tool.wrap[0]}${selected}${tool.wrap[1]}${content.slice(end)}`;
      caret = start + tool.wrap[0].length + selected.length + tool.wrap[1].length;
    }

    onChange({ content: next });
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(caret, caret);
    });
  }

  const status = saving ? "Saving…" : savedAt ? "Saved" : "";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 border-b border-border pb-3">
        {TOOLS.map((tool) => (
          <button
            key={tool.label}
            title={tool.label}
            aria-label={tool.label}
            onClick={() => applyTool(tool)}
            disabled={preview}
            className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
          >
            <tool.icon className="size-4" />
          </button>
        ))}
        <span className="ml-auto flex items-center gap-3">
          <span
            className={`text-xs ${saving ? "text-muted-foreground" : "text-primary"} transition-colors`}
          >
            {status}
          </span>
          <button
            onClick={() => setPreview((p) => !p)}
            className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {preview ? <PenLine className="size-3.5" /> : <Eye className="size-3.5" />}
            {preview ? "Write" : "Read"}
          </button>
        </span>
      </div>

      <input
        value={title}
        onChange={(event) => onChange({ title: event.target.value })}
        placeholder="Title"
        className="mt-8 w-full bg-transparent font-display text-4xl text-foreground outline-none placeholder:text-muted-foreground/60"
      />

      {preview ? (
        <div className="prose-note mt-6 min-h-[320px]">{renderMarkdown(content)}</div>
      ) : (
        <textarea
          ref={areaRef}
          value={content}
          onChange={(event) => onChange({ content: event.target.value })}
          placeholder="Keep going. Markdown works: ## heading, **bold**, - list, - [ ] task, `code`."
          className="mt-6 w-full resize-none bg-transparent text-[1.02rem] leading-[1.75] text-foreground outline-none placeholder:text-muted-foreground/70"
        />
      )}

      {liveConcepts.length > 0 ? (
        <div className="mt-10 border-t border-border pt-5">
          <p className="text-eyebrow">Concepts in this thought</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {liveConcepts.map((concept) => (
              <span
                key={concept}
                className="rounded-full border border-primary/35 bg-primary/10 px-3 py-1 text-sm text-foreground"
              >
                {concept}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
