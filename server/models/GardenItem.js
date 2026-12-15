import mongoose from "mongoose";

const gardenItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plantSlug: { type: String, required: true },
    nickname: { type: String, trim: true, maxlength: 40 },
    lastWatered: { type: Date, default: Date.now },
    wateringCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("GardenItem", gardenItemSchema);
