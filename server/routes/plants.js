import { Router } from "express";
import Plant from "../models/Plant.js";

const router = Router();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/plants?q=&tag=&limit=&exclude=
router.get("/", async (req, res, next) => {
  try {
    const { q, tag, limit, exclude } = req.query;
    const filter = {};
    if (tag && tag !== "all") filter.tag = tag;
    if (exclude) filter.slug = { $ne: exclude };
    if (q && q.trim()) {
      const rx = new RegExp(escape(q.trim()), "i");
      filter.$or = [{ name: rx }, { blurb: rx }];
    }
    let query = Plant.find(filter).sort({ order: 1 });
    if (limit) query = query.limit(Math.min(Number(limit) || 0, 100));
    res.json(await query.lean());
  } catch (err) { next(err); }
});

// GET /api/plants/tags
router.get("/tags", async (_req, res, next) => {
  try { res.json(await Plant.distinct("tag")); } catch (err) { next(err); }
});

// GET /api/plants/:slug
router.get("/:slug", async (req, res, next) => {
  try {
    const plant = await Plant.findOne({ slug: req.params.slug }).lean();
    if (!plant) return res.status(404).json({ message: "Plant not found." });
    res.json(plant);
  } catch (err) { next(err); }
});

export default router;
