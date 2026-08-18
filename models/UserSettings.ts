import mongoose, { Schema, model, models } from "mongoose";

export interface UserSettingsDocument extends mongoose.Document {
  owner: string;
  theme: "dark" | "light" | "system";
  defaultNodeType: string;
  animationLevel: "full" | "reduced" | "minimal";
  showMinimap: boolean;
  showRelationshipLabels: boolean;
  defaultLayout: "freeform" | "force" | "hierarchical" | "radial";
  reducedEffects: boolean;
  updatedAt: Date;
}

const UserSettingsSchema = new Schema<UserSettingsDocument>(
  {
    owner: { type: String, required: true, unique: true },
    theme: { type: String, enum: ["dark", "light", "system"], default: "dark" },
    defaultNodeType: { type: String, default: "concept" },
    animationLevel: { type: String, enum: ["full", "reduced", "minimal"], default: "full" },
    showMinimap: { type: Boolean, default: true },
    showRelationshipLabels: { type: Boolean, default: true },
    defaultLayout: {
      type: String,
      enum: ["freeform", "force", "hierarchical", "radial"],
      default: "freeform",
    },
    reducedEffects: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: false, updatedAt: true } }
);

export default (models.UserSettings as mongoose.Model<UserSettingsDocument>) || model<UserSettingsDocument>("UserSettings", UserSettingsSchema);
