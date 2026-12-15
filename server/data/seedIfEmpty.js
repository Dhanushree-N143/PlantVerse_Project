import fs from "fs";
import Plant from "../models/Plant.js";
import Post from "../models/Post.js";

const plants = JSON.parse(fs.readFileSync(new URL("./plants.json", import.meta.url), "utf8"));

/** On a brand-new database (e.g. first deploy on Render) load the catalogue automatically,
 *  so no shell access is needed. Does nothing once plants exist. */
export default async function seedIfEmpty() {
  if ((await Plant.estimatedDocumentCount()) > 0) return;
  await Plant.insertMany(plants);
  if ((await Post.estimatedDocumentCount()) === 0) {
    const base = Date.now();
    await Post.insertMany([
      { authorName: "User_1", text: "My Monstera just pushed out a new fenestrated leaf, so happy!", seedLikes: 4 },
      { authorName: "User_2", text: "PSA: yellow leaves on a snake plant usually means overwatering, not underwatering.", seedLikes: 7 },
      { authorName: "User_3", text: "Repotted my jade plant into terracotta today, hoping it roots well before winter.", seedLikes: 2 },
    ].map((p, i) => ({ ...p, createdAt: new Date(base - (i + 1) * 3600_000) })));
  }
  console.log(`First run: seeded ${plants.length} plants and sample posts`);
}
