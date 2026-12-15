import { Router } from "express";
import Plant from "../models/Plant.js";

const router = Router();

const ZONE_COPY = {
  tropical: "You're near the tropics, so ambient humidity is naturally high — humidity-loving plants will thrive with minimal misting.",
  temperate: "You're in a temperate zone with real seasonal swings — expect to water more in summer and rotate plants toward windows as winter light drops.",
  cold: "You're at a higher latitude with cooler, drier air for parts of the year — lean on drought-tolerant plants and consider a grow light in winter.",
};
const SEASON_TIP = {
  spring: "growth is picking up — a good time to repot or start light fertilising.",
  summer: "plants are actively growing and drinking more — check soil moisture more often.",
  autumn: "growth naturally slows — start easing off both water and fertiliser.",
  winter: "most houseplants are semi-dormant — water sparingly and hold off on fertiliser.",
};
const NORTH = ["winter","winter","spring","spring","spring","summer","summer","summer","autumn","autumn","autumn","winter"];
const FLIP = { winter: "summer", summer: "winter", spring: "autumn", autumn: "spring" };

const zoneFor = (lat) => (Math.abs(lat) < 23.5 ? "tropical" : Math.abs(lat) < 45 ? "temperate" : "cold");

// GET /api/climate?lat=&lng=&month=
router.get("/", async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return res.status(400).json({ message: "A valid lat query parameter is required." });
    }
    const month = Number.isInteger(Number(req.query.month)) ? Number(req.query.month) % 12 : new Date().getMonth();
    const zone = zoneFor(lat);
    const season = lat >= 0 ? NORTH[month] : FLIP[NORTH[month]];
    const plants = await Plant.find({ zones: zone }).sort({ order: 1 }).limit(3).lean();
    res.json({
      zone,
      hemisphere: lat >= 0 ? "Northern" : "Southern",
      season,
      seasonTip: SEASON_TIP[season],
      zoneCopy: ZONE_COPY[zone],
      plants,
    });
  } catch (err) { next(err); }
});

export default router;
