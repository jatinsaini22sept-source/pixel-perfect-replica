import ForceGraph2D, { type ForceGraphMethods } from "react-force-graph-2d";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { linkEndId, type KoviGraphData, type KoviLink, type KoviNode } from "./graph-types";

type Palette = {
  node: string;
  nodeStrong: string;
  link: string;
  linkStrong: string;
  label: string;
  background: string;
};

function readPalette(el: HTMLElement | null): Palette {
  const fallback: Palette = {
    node: "#b6bac6",
    nodeStrong: "#eda75a",
    link: "rgba(180,185,200,0.2)",
    linkStrong: "rgba(240,180,110,0.7)",
    label: "#e8eaf0",
    background: "#15181f",
  };
  if (!el || typeof window === "undefined") return fallback;
  const styles = getComputedStyle(el);
  const pick = (name: string, dflt: string) => styles.getPropertyValue(name).trim() || dflt;
  return {
    node: pick("--graph-node", fallback.node),
    nodeStrong: pick("--graph-node-strong", "#eda75a"),
    link: pick("--graph-link", fallback.link),
    linkStrong: pick("--graph-link-strong", fallback.linkStrong),
    label: pick("--graph-label", fallback.label),
    background: pick("--graph-bg", fallback.background),
  };
}

export type ForceGraphClientProps = {
  data: KoviGraphData;
  width: number;
  height: number;
  selectedId?: string | null | undefined;
  highlightIds?: string[] | undefined;
  onSelect?: (node: KoviNode | null) => void | undefined;
  labelMode?: "hover" | "hubs" | "all" | undefined;
  interactive?: boolean | undefined;
  zoomOnSelect?: boolean | undefined;
};

export default function ForceGraphClient({
  data,
  width,
  height,
  selectedId = null,
  highlightIds,
  onSelect,
  labelMode = "hubs",
  interactive = true,
  zoomOnSelect = true,
}: ForceGraphClientProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<ForceGraphMethods<KoviNode, KoviLink> | undefined>(undefined);
  const [hovered, setHovered] = useState<KoviNode | null>(null);
  const [palette, setPalette] = useState<Palette>(() => readPalette(null));
  const pointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setPalette(readPalette(hostRef.current));
    const observer = new MutationObserver(() => setPalette(readPalette(hostRef.current)));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const link of data.links) {
      const a = linkEndId(link.source);
      const b = linkEndId(link.target);
      if (!map.has(a)) map.set(a, new Set());
      if (!map.has(b)) map.set(b, new Set());
      map.get(a)!.add(b);
      map.get(b)!.add(a);
    }
    return map;
  }, [data.links]);

  const focusId = hovered?.id ?? selectedId ?? null;

  const activeSet = useMemo(() => {
    const set = new Set<string>(highlightIds ?? []);
    if (focusId) {
      set.add(focusId);
      for (const neighbour of adjacency.get(focusId) ?? []) set.add(neighbour);
    }
    return set;
  }, [adjacency, focusId, highlightIds]);

  const dimmed = activeSet.size > 0;

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph) return;
    graph.d3Force("charge")?.["strength"](-90);
    const linkForce = graph.d3Force("link") as
      | { distance: (fn: (link: KoviLink) => number) => void }
      | undefined;
    linkForce?.distance((link: KoviLink) => 40 + 50 * (1 - (link.strength ?? 0.5)));
  }, [data]);

  useEffect(() => {
    if (!zoomOnSelect || !selectedId) return;
    const graph = graphRef.current;
    const node = data.nodes.find((n) => n.id === selectedId);
    if (!graph || !node || node.x == null || node.y == null) return;
    graph.centerAt(node.x, node.y, 700);
    graph.zoom(2.4, 700);
  }, [selectedId, zoomOnSelect, data.nodes]);

  const paintNode = useCallback(
    (node: KoviNode, ctx: CanvasRenderingContext2D, scale: number) => {
      const base = node.size ?? (node.kind === "note" ? 6 : 4.5);
      const isActive = !dimmed || activeSet.has(node.id);
      const isFocus = node.id === focusId;

      // gentle breathing, phase-shifted per node
      const seed = (node.id.charCodeAt(0) + node.id.length * 7) % 100;
      const breathe = 1 + 0.06 * Math.sin(Date.now() / 1400 + seed);

      let proximity = 0;
      if (pointer.current && node.x != null && node.y != null) {
        const dx = node.x - pointer.current.x;
        const dy = node.y - pointer.current.y;
        const dist = Math.hypot(dx, dy);
        proximity = Math.max(0, 1 - dist / 110);
      }

      const radius = base * breathe * (1 + proximity * 0.35) * (isFocus ? 1.5 : 1);
      const strong = node.kind === "note" || (node.size ?? 0) >= 8 || isFocus;
      const color = strong ? palette.nodeStrong : palette.node;

      ctx.globalAlpha = isActive ? 1 : 0.18;

      if (isFocus || proximity > 0.4) {
        ctx.beginPath();
        ctx.arc(node.x!, node.y!, radius * 3.2, 0, Math.PI * 2);
        const glow = ctx.createRadialGradient(
          node.x!,
          node.y!,
          radius * 0.4,
          node.x!,
          node.y!,
          radius * 3.2,
        );
        glow.addColorStop(0, palette.nodeStrong);
        glow.addColorStop(1, "transparent");
        ctx.globalAlpha = (isFocus ? 0.26 : 0.14) * (isActive ? 1 : 0.3);
        ctx.fillStyle = glow;
        ctx.fill();
        ctx.globalAlpha = isActive ? 1 : 0.18;
      }

      ctx.beginPath();
      ctx.arc(node.x!, node.y!, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      if (node.kind === "note") {
        ctx.lineWidth = 1 / scale;
        ctx.strokeStyle = palette.label;
        ctx.globalAlpha = isActive ? 0.35 : 0.1;
        ctx.stroke();
        ctx.globalAlpha = isActive ? 1 : 0.18;
      }

      const showLabel =
        labelMode === "all" ||
        isFocus ||
        (labelMode === "hubs" && ((node.size ?? 0) >= 8 || node.kind === "note") && scale > 0.75) ||
        (activeSet.has(node.id) && scale > 1.4);

      if (showLabel) {
        const fontSize = Math.max(9, 11 / Math.max(scale, 0.6));
        ctx.font = `${isFocus ? 600 : 400} ${fontSize}px "DM Sans", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = palette.label;
        ctx.globalAlpha = isActive ? (isFocus ? 1 : 0.8) : 0.15;
        ctx.fillText(node.label, node.x!, node.y! + radius + 3.5);
      }

      ctx.globalAlpha = 1;
    },
    [activeSet, dimmed, focusId, labelMode, palette],
  );

  const linkColor = useCallback(
    (link: KoviLink) => {
      const a = linkEndId(link.source);
      const b = linkEndId(link.target);
      const active = activeSet.has(a) && activeSet.has(b);
      if (!dimmed) return palette.link;
      return active ? palette.linkStrong : palette.link;
    },
    [activeSet, dimmed, palette],
  );

  const linkWidth = useCallback(
    (link: KoviLink) => {
      const a = linkEndId(link.source);
      const b = linkEndId(link.target);
      const active = dimmed && activeSet.has(a) && activeSet.has(b);
      if (link.kind === "note-note") return active ? 2 : 1.3;
      return active ? 1.4 : 0.6;
    },
    [activeSet, dimmed],
  );

  return (
    <div
      ref={hostRef}
      className="relative h-full w-full"
      onPointerMove={(event) => {
        const graph = graphRef.current;
        if (!graph) return;
        const rect = event.currentTarget.getBoundingClientRect();
        pointer.current = graph.screen2GraphCoords(
          event.clientX - rect.left,
          event.clientY - rect.top,
        );
      }}
      onPointerLeave={() => {
        pointer.current = null;
      }}
    >
      <ForceGraph2D<KoviNode, KoviLink>
        ref={graphRef}
        graphData={data}
        width={width}
        height={height}
        backgroundColor="rgba(0,0,0,0)"
        nodeRelSize={4}
        nodeCanvasObject={paintNode}
        nodePointerAreaPaint={(node, color, ctx) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x!, node.y!, Math.max(8, (node.size ?? 5) * 1.8), 0, Math.PI * 2);
          ctx.fill();
        }}
        linkColor={linkColor}
        linkWidth={linkWidth}
        linkCurvature={0.06}
        enableNodeDrag={interactive}
        enableZoomInteraction={interactive}
        enablePanInteraction={interactive}
        onNodeHover={(node) => setHovered((node as KoviNode | null) ?? null)}
        onNodeClick={(node) => onSelect?.(node as KoviNode)}
        onBackgroundClick={() => onSelect?.(null)}
        cooldownTime={Infinity}
        d3AlphaDecay={0.012}
        d3VelocityDecay={0.42}
        warmupTicks={40}
      />
      {hovered && labelMode === "hover" ? (
        <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-border bg-popover/90 px-3 py-1.5 text-sm text-popover-foreground backdrop-blur">
          {hovered.label}
        </div>
      ) : null}
    </div>
  );
}
