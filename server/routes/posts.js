import { Router } from "express";
import Post from "../models/Post.js";
import { optionalAuth, protect } from "../middleware/auth.js";

const router = Router();

// GET /api/posts?view=mine
router.get("/", optionalAuth, async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.view === "mine") {
      if (!req.user) return res.status(401).json({ message: "Please log in to see your posts." });
      filter.author = req.user._id;
    }
    const posts = await Post.find(filter).sort({ createdAt: -1 });
    res.json(posts.map((p) => p.toClient(req.user?._id)));
  } catch (err) { next(err); }
});

// POST /api/posts
router.post("/", protect, async (req, res, next) => {
  try {
    const text = String(req.body.text || "").trim();
    if (!text) return res.status(400).json({ message: "Write something before posting." });
    const post = await Post.create({ author: req.user._id, authorName: req.user.name, text });
    res.status(201).json(post.toClient(req.user._id));
  } catch (err) { next(err); }
});

// POST /api/posts/:id/like  -> toggle like
router.post("/:id/like", protect, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    const uid = String(req.user._id);
    const has = post.likes.some((l) => String(l) === uid);
    post.likes = has ? post.likes.filter((l) => String(l) !== uid) : [...post.likes, req.user._id];
    await post.save();
    res.json(post.toClient(req.user._id));
  } catch (err) { next(err); }
});

// DELETE /api/posts/:id  (author only)
router.delete("/:id", protect, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found." });
    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only delete your own posts." });
    }
    await post.deleteOne();
    res.json({ id: req.params.id });
  } catch (err) { next(err); }
});

export default router;
