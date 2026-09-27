import { useEffect, useRef, useState } from "react";

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, inView };
}

const CAPTURE_TEXT = "Why do people struggle to focus when they have unlimited information?";
const CAPTURE_CONCEPTS = ["Attention", "Information", "Focus", "Technology"];

export function CaptureDemo() {
  const { ref, inView } = useInView<HTMLDivElement>();
  const [typed, setTyped] = useState("");

  useEffect(() => {
    if (!inView) return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setTyped(CAPTURE_TEXT.slice(0, i));
      if (i >= CAPTURE_TEXT.length) window.clearInterval(timer);
    }, 26);
    return () => window.clearInterval(timer);
  }, [inView]);

  return (
    <div ref={ref} className="panel p-6 sm:p-8">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>New thought</span>
        <span className={typed.length === CAPTURE_TEXT.length ? "text-primary" : ""}>
          {typed.length === CAPTURE_TEXT.length ? "Saved" : "Writing…"}
        </span>
      </div>
      <p className="mt-5 font-display text-2xl leading-snug text-foreground sm:text-[1.7rem]">
        {typed}
        <span className="ml-0.5 inline-block h-6 w-[2px] animate-pulse-soft bg-primary align-middle" />
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        {CAPTURE_CONCEPTS.map((concept, i) => (
          <span
            key={concept}
            className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-sm text-foreground"
            style={{
              opacity: typed.length === CAPTURE_TEXT.length ? undefined : 0,
              animation:
                typed.length === CAPTURE_TEXT.length
                  ? `rise 0.6s cubic-bezier(0.22,1,0.36,1) ${i * 0.16}s both`
                  : undefined,
            }}
          >
            {concept}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ConnectDemo() {
  const { ref, inView } = useInView<HTMLDivElement>();

  return (
    <div ref={ref} className="relative">
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <article className="panel-quiet p-5">
          <p className="text-eyebrow">Written in March</p>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-foreground">
            “I keep reaching for my phone between paragraphs. I finish fewer books than I start.”
          </p>
        </article>

        <div className="flex items-center justify-center py-2 sm:py-0">
          <div
            className="flex flex-col items-center gap-2"
            style={{ animation: inView ? "rise 0.7s cubic-bezier(0.22,1,0.36,1) 0.35s both" : "none", opacity: inView ? undefined : 0 }}
          >
            <span className="h-8 w-px bg-primary/60 sm:hidden" />
            <span className="hidden h-px w-10 bg-primary/60 sm:block" />
            <span className="rounded-full border border-primary/50 bg-primary/15 px-3 py-1 text-sm text-foreground">
              Attention
            </span>
            <span className="h-8 w-px bg-primary/60 sm:hidden" />
            <span className="hidden h-px w-10 bg-primary/60 sm:block" />
          </div>
        </div>

        <article className="panel-quiet p-5">
          <p className="text-eyebrow">Written in July</p>
          <p className="mt-3 text-[0.95rem] leading-relaxed text-foreground">
            “The best engineers I know protect long uninterrupted hours like it's a religion.”
          </p>
        </article>
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        KOVI finds relationships between thoughts you wrote separately.
      </p>
    </div>
  );
}
