import mongoose, { Schema, model, models, Types } from "mongoose";

export interface VisitDocument extends mongoose.Document {
  node: Types.ObjectId;
  visitedAt: Date;
}

const VisitSchema = new Schema<VisitDocument>({
  node: { type: Schema.Types.ObjectId, ref: "Node", required: true, index: true },
  visitedAt: { type: Date, default: Date.now, index: true },
});

export default (models.Visit as mongoose.Model<VisitDocument>) || model<VisitDocument>("Visit", VisitSchema);
