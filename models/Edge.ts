import mongoose, { Schema, model, models, Types } from "mongoose";

export const RELATIONSHIP_TYPES = [
  "led to",
  "caused by",
  "related to",
  "contradicted by",
  "inspired",
  "explained by",
  "part of",
  "occurred during",
  "influenced",
  "associated with",
  "custom",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export interface EdgeDocument extends mongoose.Document {
  source: Types.ObjectId;
  target: Types.ObjectId;
  relationship: RelationshipType;
  label?: string;
  rabbitHoles: Types.ObjectId[];
  createdAt: Date;
}

const EdgeSchema = new Schema<EdgeDocument>(
  {
    source: { type: Schema.Types.ObjectId, ref: "Node", required: true, index: true },
    target: { type: Schema.Types.ObjectId, ref: "Node", required: true, index: true },
    relationship: { type: String, enum: RELATIONSHIP_TYPES, default: "related to" },
    label: { type: String, maxlength: 100 },
    rabbitHoles: [{ type: Schema.Types.ObjectId, ref: "RabbitHole", index: true }],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

EdgeSchema.index({ source: 1, target: 1 }, { unique: false });

export default (models.Edge as mongoose.Model<EdgeDocument>) || model<EdgeDocument>("Edge", EdgeSchema);
