import { Router } from "express";
import Plant from "../models/Plant.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);

// GET /api/favorites  -> full plant documents
router.get("/", async (req, res, next) => {
  try {
    const plants = await Plant.find({ slug: { $in: req.user.favorites } }).sort({ order: 1 }).lean();
    res.json(plants);
  } catch (err) { next(err); }
});

// POST /api/favorites/:slug  -> toggle
router.post("/:slug", async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!(await Plant.exists({ slug }))) return res.status(404).json({ message: "Plant not found." });
    const user = req.user;
    const active = !user.favorites.includes(slug);
    user.favorites = active ? [...user.favorites, slug] : user.favorites.filter((s) => s !== slug);
    await user.save();
    res.json({ favorites: user.favorites, active });
  } catch (err) { next(err); }
});

export default router;
