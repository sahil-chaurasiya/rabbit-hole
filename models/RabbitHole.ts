import mongoose, { Schema, model, models, Types } from "mongoose";

export const RABBIT_HOLE_STATUSES = ["exploring", "paused", "satisfied", "never-ending"] as const;
export type RabbitHoleStatus = (typeof RABBIT_HOLE_STATUSES)[number];

export interface ExplorationStep {
  _id: Types.ObjectId;
  node: Types.ObjectId;
  note?: string;
  visitedAt: Date;
}

export interface RabbitHoleDocument extends mongoose.Document {
  title: string;
  slug: string;
  startingQuestion: string;
  description?: string;
  accent: string;
  status: RabbitHoleStatus;
  tags: string[];
  explorationPath: ExplorationStep[];
  createdAt: Date;
  updatedAt: Date;
  lastExploredAt: Date;
}

const ExplorationStepSchema = new Schema<ExplorationStep>(
  {
    node: { type: Schema.Types.ObjectId, ref: "Node", required: true },
    note: { type: String, maxlength: 300 },
    visitedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const RabbitHoleSchema = new Schema<RabbitHoleDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, index: true },
    startingQuestion: { type: String, required: true, trim: true, maxlength: 400 },
    description: { type: String, maxlength: 2000 },
    accent: { type: String, default: "ember" },
    status: { type: String, enum: RABBIT_HOLE_STATUSES, default: "exploring", index: true },
    tags: { type: [String], default: [], index: true },
    explorationPath: { type: [ExplorationStepSchema], default: [] },
    lastExploredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

RabbitHoleSchema.index({ title: "text", startingQuestion: "text", description: "text" });

export default (models.RabbitHole as mongoose.Model<RabbitHoleDocument>) || model<RabbitHoleDocument>("RabbitHole", RabbitHoleSchema);
