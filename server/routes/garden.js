import { Router } from "express";
import Plant from "../models/Plant.js";
import GardenItem from "../models/GardenItem.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.use(protect);
const DAY = 86_400_000;
const MAX_PLANTS = 30;

export function describe(item, plant, factor = 1) {
  const interval = Math.max(1, Math.round((plant?.waterDays || 7) * factor));
  const daysSince = Math.floor((Date.now() - item.lastWatered.getTime()) / DAY);
  const dueIn = interval - daysSince;
  return {
    id: item._id,
    plantSlug: item.plantSlug,
    plant: plant ? { slug: plant.slug, name: plant.name, img: plant.img, color: plant.color, light: plant.light, water: plant.water } : null,
    nickname: item.nickname || plant?.name,
    lastWatered: item.lastWatered,
    wateringCount: item.wateringCount,
    intervalDays: interval,
    daysSinceWatered: daysSince,
    dueIn,
    status: dueIn < 0 ? "overdue" : dueIn === 0 ? "today" : dueIn <= 1 ? "soon" : "ok",
  };
}

export async function loadGarden(userId, factor = 1) {
  const items = await GardenItem.find({ user: userId }).sort({ createdAt: 1 });
  const plants = await Plant.find({ slug: { $in: items.map((i) => i.plantSlug) } }).lean();
  const bySlug = Object.fromEntries(plants.map((p) => [p.slug, p]));
  return items.map((i) => describe(i, bySlug[i.plantSlug], factor));
}

const parseFactor = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0.5), 2) : 1;
};

// GET /api/garden?factor=0.85  (factor comes from the weather-based advice)
router.get("/", async (req, res, next) => {
  try { res.json(await loadGarden(req.user._id, parseFactor(req.query.factor))); } catch (err) { next(err); }
});

// POST /api/garden  { plantSlug, nickname }
router.post("/", async (req, res, next) => {
  try {
    const { plantSlug, nickname } = req.body;
    const plant = await Plant.findOne({ slug: String(plantSlug) }).lean();
    if (!plant) return res.status(404).json({ message: "Plant not found." });
    if ((await GardenItem.countDocuments({ user: req.user._id })) >= MAX_PLANTS) {
      return res.status(400).json({ message: `Your garden is full (${MAX_PLANTS} plants max).` });
    }
    const item = await GardenItem.create({
      user: req.user._id, plantSlug: plant.slug, nickname: nickname ? String(nickname).slice(0, 40) : undefined,
    });
    res.status(201).json(describe(item, plant, parseFactor(req.query.factor)));
  } catch (err) { next(err); }
});

// POST /api/garden/:id/water
router.post("/:id/water", async (req, res, next) => {
  try {
    const item = await GardenItem.findOne({ _id: req.params.id, user: req.user._id });
    if (!item) return res.status(404).json({ message: "Plant not found in your garden." });
    item.lastWatered = new Date();
    item.wateringCount += 1;
    await item.save();
    const plant = await Plant.findOne({ slug: item.plantSlug }).lean();
    res.json(describe(item, plant, parseFactor(req.query.factor)));
  } catch (err) { next(err); }
});

// DELETE /api/garden/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const out = await GardenItem.deleteOne({ _id: req.params.id, user: req.user._id });
    if (!out.deletedCount) return res.status(404).json({ message: "Plant not found in your garden." });
    res.json({ id: req.params.id });
  } catch (err) { next(err); }
});

export default router;
