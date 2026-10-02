export type GraphKind = "concept" | "note" | "hub";

export type KoviNode = {
  id: string;
  label: string;
  kind: GraphKind;
  size?: number | undefined;
  cluster?: string | undefined;
  blurb?: string | undefined;
  meta?: Record<string, unknown> | undefined;
  /** injected by the force engine */
  x?: number | undefined;
  y?: number | undefined;
  vx?: number | undefined;
  vy?: number | undefined;
};

export type KoviLink = {
  source: string | KoviNode;
  target: string | KoviNode;
  strength?: number | undefined;
  kind?: "note-concept" | "note-note" | "concept-concept" | undefined;
};

export type KoviGraphData = { nodes: KoviNode[]; links: KoviLink[] };

export function linkEndId(end: string | KoviNode): string {
  return typeof end === "string" ? end : end.id;
}
