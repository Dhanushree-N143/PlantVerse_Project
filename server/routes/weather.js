import { Router } from "express";
import { getWeather } from "../services/weather.js";

const router = Router();

// GET /api/weather?lat=&lng=
router.get("/", async (req, res) => {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return res.status(400).json({ message: "Valid lat and lng query parameters are required." });
  }
  try {
    res.json(await getWeather(lat, lng));
  } catch {
    res.status(502).json({ message: "Couldn't fetch the weather right now." });
  }
});

export default router;
