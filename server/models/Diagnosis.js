import mongoose from "mongoose";

// Stores the AI result only — the uploaded photo itself is never saved.
const diagnosisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    plantName: String,
    catalogSlug: String,
    health: String,
    summary: String,
    result: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

export default mongoose.model("Diagnosis", diagnosisSchema);
