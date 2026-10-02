import { Suspense, lazy, useEffect, useRef, useState } from "react";

import type { KoviGraphData, KoviNode } from "./graph-types";

const ForceGraphClient = lazy(() => import("./ForceGraphClient"));

export type KnowledgeGraphProps = {
  data: KoviGraphData;
  selectedId?: string | null;
  highlightIds?: string[] | undefined;
  onSelect?: (node: KoviNode | null) => void;
  labelMode?: "hover" | "hubs" | "all";
  interactive?: boolean | undefined;
  zoomOnSelect?: boolean;
  className?: string;
};

/**
 * Client-only, self-measuring host for the canvas force graph.
 * Rendering is isolated here so unrelated app state never re-renders it.
 */
export function KnowledgeGraph({ className, ...props }: KnowledgeGraphProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      setSize({ width: Math.max(1, Math.round(rect.width)), height: Math.max(1, Math.round(rect.height)) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted]);

  return (
    <div ref={hostRef} className={className ?? "h-full w-full"}>
      {mounted && size ? (
        <Suspense fallback={null}>
          <ForceGraphClient {...props} width={size.width} height={size.height} />
        </Suspense>
      ) : null}
    </div>
  );
}
