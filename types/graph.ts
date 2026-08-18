export type NodeType =
  | "question"
  | "concept"
  | "person"
  | "event"
  | "place"
  | "book"
  | "film"
  | "article"
  | "video"
  | "discovery"
  | "theory"
  | "organization"
  | "custom";

export type QuestionStatus = "unanswered" | "partial" | "answered" | "abandoned";

export type RelationshipType =
  | "led to"
  | "caused by"
  | "related to"
  | "contradicted by"
  | "inspired"
  | "explained by"
  | "part of"
  | "occurred during"
  | "influenced"
  | "associated with"
  | "custom";

export type RabbitHoleStatus = "exploring" | "paused" | "satisfied" | "never-ending";

export interface GraphNode {
  id: string;
  title: string;
  type: NodeType;
  favourite: boolean;
  position: { x: number; y: number };
  connectionCount: number;
  unresolvedQuestionCount: number;
  lastVisitedAt: string | null;
  createdAt: string;
  rabbitHoles: string[];
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: RelationshipType | string;
  label?: string;
  rabbitHoles: string[];
}

export interface RabbitHoleSummary {
  _id: string;
  title: string;
  slug: string;
  startingQuestion: string;
  description?: string;
  accent: string;
  status: RabbitHoleStatus;
  tags: string[];
  nodeCount: number;
  createdAt: string;
  lastExploredAt: string;
}
