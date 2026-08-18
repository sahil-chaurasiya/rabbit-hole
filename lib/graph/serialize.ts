import type { NodeDocument } from "@/models/Node";
import type { EdgeDocument } from "@/models/Edge";

/** Minimal shape sent to the graph view - avoids shipping full notes/body text. */
export interface LightNode {
  id: string;
  title: string;
  type: string;
  favourite: boolean;
  position: { x: number; y: number };
  connectionCount: number;
  unresolvedQuestionCount: number;
  lastVisitedAt: string | null;
  createdAt: string;
  rabbitHoles: string[];
}

export interface LightEdge {
  id: string;
  source: string;
  target: string;
  relationship: string;
  label?: string;
  rabbitHoles: string[];
}

export function toLightNode(
  doc: NodeDocument & { _id: unknown },
  connectionCount: number
): LightNode {
  const obj = doc as unknown as {
    _id: { toString(): string };
    title: string;
    type: string;
    favourite: boolean;
    position?: { x: number; y: number };
    questions: { status: string }[];
    lastVisitedAt?: Date;
    createdAt: Date;
    rabbitHoles: { toString(): string }[];
  };
  return {
    id: obj._id.toString(),
    title: obj.title,
    type: obj.type,
    favourite: obj.favourite,
    position: obj.position ?? { x: 0, y: 0 },
    connectionCount,
    unresolvedQuestionCount: (obj.questions || []).filter((q) => q.status === "unanswered").length,
    lastVisitedAt: obj.lastVisitedAt ? obj.lastVisitedAt.toISOString() : null,
    createdAt: obj.createdAt.toISOString(),
    rabbitHoles: (obj.rabbitHoles || []).map((r) => r.toString()),
  };
}

export function toLightEdge(doc: EdgeDocument & { _id: unknown }): LightEdge {
  const obj = doc as unknown as {
    _id: { toString(): string };
    source: { toString(): string };
    target: { toString(): string };
    relationship: string;
    label?: string;
    rabbitHoles: { toString(): string }[];
  };
  return {
    id: obj._id.toString(),
    source: obj.source.toString(),
    target: obj.target.toString(),
    relationship: obj.relationship,
    label: obj.label,
    rabbitHoles: (obj.rabbitHoles || []).map((r) => r.toString()),
  };
}
