import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import connectDB from "./config/db.js";
import seedIfEmpty from "./data/seedIfEmpty.js";
import authRoutes from "./routes/auth.js";
import plantRoutes from "./routes/plants.js";
import favoriteRoutes from "./routes/favorites.js";
import postRoutes from "./routes/posts.js";
import climateRoutes from "./routes/climate.js";
import gardenRoutes from "./routes/garden.js";
import weatherRoutes from "./routes/weather.js";
import aiRoutes from "./routes/ai.js";
import { notFound, errorHandler } from "./middleware/error.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set("trust proxy", 1); // behind Render's proxy, so rate limiting sees real client IPs

// CLIENT_URL may hold several comma-separated origins, e.g. "https://plantverse.vercel.app,http://localhost:5173"
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((o) => o.trim().replace(/\/+$/, ""));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)) }));
// Plant Doctor uploads a (client-resized) photo as base64, so it gets a larger body limit.
// This must be registered before the global parser.
app.use("/api/ai/diagnose", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/plants", plantRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/climate", climateRoutes);
app.use("/api/garden", gardenRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api", notFound);

// In production, serve the built React app from client/dist
const clientDist = path.resolve(__dirname, "../client/dist");
if (process.env.NODE_ENV === "production" && fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB()
  .then(seedIfEmpty)
  .then(() => app.listen(PORT, () => console.log(`PlantVerse API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("Failed to start:", err.message);
    process.exit(1);
  });
