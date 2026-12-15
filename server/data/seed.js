import "dotenv/config";
import fs from "fs";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Plant from "../models/Plant.js";
import Post from "../models/Post.js";

const plants = JSON.parse(fs.readFileSync(new URL("./plants.json", import.meta.url), "utf8"));

const posts = [
  { authorName: "User_1", text: "My Monstera just pushed out a new fenestrated leaf, so happy!", seedLikes: 4 },
  { authorName: "User_2", text: "PSA: yellow leaves on a snake plant usually means overwatering, not underwatering.", seedLikes: 7 },
  { authorName: "User_3", text: "Repotted my jade plant into terracotta today, hoping it roots well before winter.", seedLikes: 2 },
];

async function seed() {
  await connectDB();
  await Plant.deleteMany({});
  await Plant.insertMany(plants);
  console.log(`Seeded ${plants.length} plants`);

  // Only replace seeded posts (author == null); keep real user posts.
  await Post.deleteMany({ author: null });
  const base = Date.now();
  await Post.insertMany(posts.map((p, i) => ({ ...p, createdAt: new Date(base - (i + 1) * 3600_000) })));
  console.log(`Seeded ${posts.length} community posts`);

  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });
