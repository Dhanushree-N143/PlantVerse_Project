import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // null for seeded posts
    authorName: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    seedLikes: { type: Number, default: 0 }, // like count carried over from seed data
  },
  { timestamps: true }
);

postSchema.methods.toClient = function (userId) {
  const uid = userId ? String(userId) : null;
  return {
    id: this._id,
    authorName: this.authorName,
    text: this.text,
    likes: this.seedLikes + this.likes.length,
    liked: uid ? this.likes.some((l) => String(l) === uid) : false,
    mine: uid ? String(this.author) === uid : false,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("Post", postSchema);
