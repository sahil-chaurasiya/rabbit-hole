import mongoose, { Schema, model, models, Types } from "mongoose";

export const SOURCE_TYPES = [
  "website",
  "article",
  "wikipedia",
  "youtube",
  "documentary",
  "book",
  "paper",
  "podcast",
  "custom",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export interface SourceDocument extends mongoose.Document {
  title: string;
  url?: string;
  type: SourceType;
  author?: string;
  notes?: string;
  hostname?: string;
  description?: string;
  favicon?: string;
  favourite: boolean;
  nodes: Types.ObjectId[];
  dateAccessed: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SourceSchema = new Schema<SourceDocument>(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    url: { type: String, maxlength: 2000 },
    type: { type: String, enum: SOURCE_TYPES, default: "website" },
    author: { type: String, maxlength: 200 },
    notes: { type: String, maxlength: 2000 },
    hostname: { type: String, maxlength: 200 },
    description: { type: String, maxlength: 500 },
    favicon: { type: String, maxlength: 2000 },
    favourite: { type: Boolean, default: false },
    nodes: [{ type: Schema.Types.ObjectId, ref: "Node", index: true }],
    dateAccessed: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default (models.Source as mongoose.Model<SourceDocument>) || model<SourceDocument>("Source", SourceSchema);
