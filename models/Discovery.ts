import mongoose, { Schema, model, models, Types } from "mongoose";

export interface DiscoveryDocument extends mongoose.Document {
  text: string;
  node: Types.ObjectId;
  rabbitHoles: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const DiscoverySchema = new Schema<DiscoveryDocument>(
  {
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    node: { type: Schema.Types.ObjectId, ref: "Node", required: true, index: true },
    rabbitHoles: [{ type: Schema.Types.ObjectId, ref: "RabbitHole", index: true }],
  },
  { timestamps: true }
);

DiscoverySchema.index({ text: "text" });

export default (models.Discovery as mongoose.Model<DiscoveryDocument>) || model<DiscoveryDocument>("Discovery", DiscoverySchema);
