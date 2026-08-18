import mongoose, { Schema, model, models, Types } from "mongoose";

export const NODE_TYPES = [
  "question",
  "concept",
  "person",
  "event",
  "place",
  "book",
  "film",
  "article",
  "video",
  "discovery",
  "theory",
  "organization",
  "custom",
] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const QUESTION_STATUSES = ["unanswered", "partial", "answered", "abandoned"] as const;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

export interface EmbeddedQuestion {
  _id: Types.ObjectId;
  text: string;
  status: QuestionStatus;
  createdAt: Date;
}

export interface EmbeddedSourceRef {
  _id: Types.ObjectId;
  source: Types.ObjectId;
  addedAt: Date;
}

export interface EmbeddedDiscoveryRef {
  _id: Types.ObjectId;
  discovery: Types.ObjectId;
  addedAt: Date;
}

export interface NodeDocument extends mongoose.Document {
  title: string;
  slug: string;
  type: NodeType;
  summary?: string;
  notes?: string;
  tags: string[];
  rabbitHoles: Types.ObjectId[];
  questions: EmbeddedQuestion[];
  sourceRefs: EmbeddedSourceRef[];
  discoveryRefs: EmbeddedDiscoveryRef[];
  favourite: boolean;
  position: { x: number; y: number };
  visitCount: number;
  createdAt: Date;
  updatedAt: Date;
  lastVisitedAt?: Date;
}

const QuestionSchema = new Schema<EmbeddedQuestion>(
  {
    text: { type: String, required: true, trim: true, maxlength: 500 },
    status: { type: String, enum: QUESTION_STATUSES, default: "unanswered" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const SourceRefSchema = new Schema<EmbeddedSourceRef>(
  {
    source: { type: Schema.Types.ObjectId, ref: "Source", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const DiscoveryRefSchema = new Schema<EmbeddedDiscoveryRef>(
  {
    discovery: { type: Schema.Types.ObjectId, ref: "Discovery", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const NodeSchema = new Schema<NodeDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    slug: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: NODE_TYPES, default: "concept", index: true },
    summary: { type: String, maxlength: 600 },
    notes: { type: String, maxlength: 20000 },
    tags: { type: [String], default: [], index: true },
    rabbitHoles: [{ type: Schema.Types.ObjectId, ref: "RabbitHole", index: true }],
    questions: { type: [QuestionSchema], default: [] },
    sourceRefs: { type: [SourceRefSchema], default: [] },
    discoveryRefs: { type: [DiscoveryRefSchema], default: [] },
    favourite: { type: Boolean, default: false, index: true },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 },
    },
    visitCount: { type: Number, default: 0 },
    lastVisitedAt: { type: Date },
  },
  { timestamps: true }
);

NodeSchema.index({ title: "text", summary: "text", notes: "text", tags: "text" });

export default (models.Node as mongoose.Model<NodeDocument>) || model<NodeDocument>("Node", NodeSchema);
