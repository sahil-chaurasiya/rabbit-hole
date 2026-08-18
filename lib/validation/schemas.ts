import { z } from "zod";
import { NODE_TYPES, QUESTION_STATUSES } from "@/models/Node";
import { RELATIONSHIP_TYPES } from "@/models/Edge";
import { RABBIT_HOLE_STATUSES } from "@/models/RabbitHole";
import { SOURCE_TYPES } from "@/models/Source";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const createNodeSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(300),
  type: z.enum(NODE_TYPES).default("concept"),
  summary: z.string().max(600).optional(),
  parentId: objectId.optional(),
  relationship: z.enum(RELATIONSHIP_TYPES).optional(),
  rabbitHoleId: objectId.optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
});
export type CreateNodeInput = z.infer<typeof createNodeSchema>;

export const updateNodeSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  type: z.enum(NODE_TYPES).optional(),
  summary: z.string().max(600).optional(),
  notes: z.string().max(20000).optional(),
  tags: z.array(z.string().max(40)).max(30).optional(),
  favourite: z.boolean().optional(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  rabbitHoles: z.array(objectId).optional(),
});
export type UpdateNodeInput = z.infer<typeof updateNodeSchema>;

export const createEdgeSchema = z.object({
  source: objectId,
  target: objectId,
  relationship: z.enum(RELATIONSHIP_TYPES).default("related to"),
  label: z.string().max(100).optional(),
  rabbitHoleId: objectId.optional(),
});
export type CreateEdgeInput = z.infer<typeof createEdgeSchema>;

export const updateEdgeSchema = z.object({
  relationship: z.enum(RELATIONSHIP_TYPES).optional(),
  label: z.string().max(100).optional(),
});
export type UpdateEdgeInput = z.infer<typeof updateEdgeSchema>;

export const createRabbitHoleSchema = z.object({
  title: z.string().trim().min(1).max(200),
  startingQuestion: z.string().trim().min(1).max(400),
  description: z.string().max(2000).optional(),
  accent: z.string().max(30).optional(),
  tags: z.array(z.string().max(40)).max(30).optional(),
});
export type CreateRabbitHoleInput = z.infer<typeof createRabbitHoleSchema>;

export const updateRabbitHoleSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  accent: z.string().max(30).optional(),
  status: z.enum(RABBIT_HOLE_STATUSES).optional(),
  tags: z.array(z.string().max(40)).max(30).optional(),
});
export type UpdateRabbitHoleInput = z.infer<typeof updateRabbitHoleSchema>;

export const createQuestionSchema = z.object({
  nodeId: objectId,
  text: z.string().trim().min(1).max(500),
});
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

export const updateQuestionSchema = z.object({
  text: z.string().trim().min(1).max(500).optional(),
  status: z.enum(QUESTION_STATUSES).optional(),
});
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;

export const createSourceSchema = z.object({
  nodeId: objectId,
  title: z.string().trim().min(1).max(300),
  url: z.string().url().max(2000).optional().or(z.literal("")),
  type: z.enum(SOURCE_TYPES).default("website"),
  author: z.string().max(200).optional(),
  notes: z.string().max(2000).optional(),
});
export type CreateSourceInput = z.infer<typeof createSourceSchema>;

export const createDiscoverySchema = z.object({
  nodeId: objectId,
  text: z.string().trim().min(1).max(1000),
});
export type CreateDiscoveryInput = z.infer<typeof createDiscoverySchema>;

export const metadataFetchSchema = z.object({
  url: z.string().url().max(2000),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(["dark", "light", "system"]).optional(),
  defaultNodeType: z.enum(NODE_TYPES).optional(),
  animationLevel: z.enum(["full", "reduced", "minimal"]).optional(),
  showMinimap: z.boolean().optional(),
  showRelationshipLabels: z.boolean().optional(),
  defaultLayout: z.enum(["freeform", "force", "hierarchical", "radial"]).optional(),
  reducedEffects: z.boolean().optional(),
});

export { objectId };
