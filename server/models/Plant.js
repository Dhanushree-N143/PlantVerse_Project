import mongoose from "mongoose";

const plantSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    latin: String,
    tag: { type: String, index: true },
    blurb: String,
    desc: String,
    light: String,
    water: String,
    humidity: String,
    temp: String,
    pet: String,
    color: { type: String, default: "#3f7d3a" },
    img: String,
    waterDays: { type: Number, default: 7 }, // typical days between waterings
    zones: [{ type: String, enum: ["tropical", "temperate", "cold"] }],
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Plant", plantSchema);
