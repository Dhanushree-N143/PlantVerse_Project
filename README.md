# PlantVerse — MERN Stack Edition + AI

PlantVerse is a responsive plant-care web app: a plant catalogue, detailed care guides, favourites, climate-aware tips and a community feed. This version rebuilds the original HTML/CSS/JS project on the **MERN stack** — **M**ongoDB, **E**xpress, **R**eact and **N**ode.js — replacing browser Local Storage with a real database, real accounts and a REST API.

## ✨ AI features

| Feature | What it does |
| --- | --- |
| **PlantBot** (chat bubble on every page) | Streaming AI assistant. It knows the PlantVerse catalogue, your garden and favourites, and which Care Guide you're viewing. Supports voice dictation (Chrome/Edge/Safari). |
| **Plant Doctor** (`/doctor`) | Upload or snap a photo → plant identification, health rating, likely issues, treatment steps and prevention tips. Results are saved as "Recent checkups" (the photo itself is **not** stored). |
| **Plant Matchmaker** (`/matchmaker`) | Four-question quiz (+ free text) → AI picks the best plants *from your catalogue* with a match score and reasons. Pet-safety aware. |
| **My Garden** (`/garden`) | Track the plants you own, one-tap "Water" (with a synthesized chime), overdue/due-soon status, optional browser reminders. |
| **AI weekly care plan** | One click turns your garden + weather into a 7-day schedule with seasonal tips. |
| **Weather-smart watering** | The Care Guide location panel now fetches live weather (Open-Meteo, no key needed); hot/cold/rainy conditions automatically stretch or shorten your garden's watering intervals. |

These deliver most of the original README's "Future Enhancements": plant disease detection & identification, personalised care reminders, weather-based watering, and user activity tracking.

### Enabling AI (Google Gemini — free tier available)

1. Create a free API key at https://aistudio.google.com/apikey (no credit card needed).
2. Put it in `server/.env`:
   ```
   GEMINI_API_KEY=your-key
   GEMINI_MODEL=gemini-3.5-flash-lite   # optional
   ```
3. Restart the server. Without a key the app still works — AI screens simply explain that AI isn't configured.

Gemini model names change often. If `GEMINI_MODEL` isn't available to your key, the server automatically tries other current models and logs which ones it skipped. The free tier has per-minute and per-day request limits; when they're reached, PlantBot says so and works again after the limit resets.

**Privacy & safety notes**
- The key lives only on the server; the browser never sees it.
- All AI endpoints require login and are rate-limited (chat 20/min, Doctor 6/min, Matchmaker 8/min, care plan 4/min per user).
- Photos are resized in the browser (max 1024px), sent to Google Gemini for analysis and not saved in your database. Check Google's terms for the free tier — free-tier content may be used to improve Google's products, so avoid uploading anything private.
- Model replies are rendered as plain React elements (never raw HTML), user-supplied text is treated as data in the prompts, and recommended plant slugs are validated against the database.
- AI diagnoses are guidance, not professional advice — the UI says so.

## What changed from the original static site

| Feature | Original (static site) | MERN version |
| --- | --- | --- |
| Pages | 6 separate HTML files | React single-page app with React Router |
| Plant data | Hard-coded in `js/data.js` | `plants` collection in MongoDB, served by `/api/plants` |
| Search & filter | Client-side array filter | Server-side regex search + tag filter |
| Login / Register | Fake — any email logged you in | Real accounts: bcrypt-hashed passwords, JWT auth, duplicate-email check |
| Favourites | Local Storage (per browser) | Stored on the user document, follows you across devices |
| Community posts | Local Storage | `posts` collection; likes tracked per user; only authors can delete |
| Climate tips | Computed in the browser | `/api/climate` returns zone, season, tips and recommended plants from the DB |
| "By the numbers" | Hard-coded | Live counts from the database |

The look and feel is unchanged: the original `style.css` is reused as `client/src/index.css`. Canvas growth simulator, Geolocation (one-shot + live tracking), audio, video and SVG graphics are all kept as React components.

## Project structure

```
PlantVerse/
├── package.json            # root scripts (run client + server together)
├── server/                 # Express + MongoDB API
│   ├── server.js
│   ├── config/db.js
│   ├── models/             # User, Plant, Post (Mongoose)
│   ├── routes/             # auth, plants, favorites, posts, climate, garden, weather, ai
│   ├── services/           # gemini.js (API client), weather.js
│   ├── middleware/         # JWT auth, error handling
│   ├── data/               # plants.json + seed.js
│   └── .env.example
└── client/                 # React (Vite)
    ├── index.html
    ├── public/assets/      # plant images, audio
    └── src/
        ├── api/client.js   # fetch wrapper
        ├── context/        # AuthContext, ToastContext
        ├── components/     # Layout, AccountMenu, PlantCard, GrowthCanvas, GeoPanel…
        └── pages/          # AuthPage, Home, Plants, CareGuide, Community, About
```

## Getting started

**Prerequisites:** Node.js 18+ and MongoDB (install locally, or use a free MongoDB Atlas cluster).

```bash
# 1. Install everything
npm run install-all

# 2. Configure the server
cp server/.env.example server/.env
#    then edit server/.env — set MONGO_URI and a long random JWT_SECRET

# 3. Load the plant catalogue and sample posts into MongoDB
npm run seed        # re-run after upgrading: adds watering intervals used by My Garden

# 4. Run API (port 5000) and React dev server (port 5173) together
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies `/api` requests to Express.

### Production build

```bash
npm run build                     # builds client/dist
NODE_ENV=production npm start     # Express serves the API and the built React app on port 5000
```

## API reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | – | Create account → `{ token, user }` |
| POST | `/api/auth/login` | – | Log in → `{ token, user }` |
| GET | `/api/auth/me` | ✓ | Current user |
| GET | `/api/plants?q=&tag=&limit=&exclude=` | – | List / search plants |
| GET | `/api/plants/:slug` | – | One plant |
| GET | `/api/favorites` | ✓ | Your favourite plants |
| POST | `/api/favorites/:slug` | ✓ | Toggle a favourite |
| GET | `/api/posts?view=mine` | optional | Community feed (or only your posts) |
| POST | `/api/posts` | ✓ | Create a post |
| POST | `/api/posts/:id/like` | ✓ | Toggle like |
| DELETE | `/api/posts/:id` | ✓ (author) | Delete your post |
| GET | `/api/climate?lat=&lng=` | – | Climate zone, season tip, recommended plants |
| GET | `/api/weather?lat=&lng=` | – | Live weather + watering advice and interval factor |
| GET | `/api/garden?factor=` | ✓ | Your garden with watering status |
| POST | `/api/garden` | ✓ | Add a plant `{ plantSlug, nickname }` |
| POST | `/api/garden/:id/water` | ✓ | Mark as watered |
| DELETE | `/api/garden/:id` | ✓ | Remove from garden |
| GET | `/api/ai/status` | – | Whether AI is configured |
| POST | `/api/ai/chat` | ✓ | PlantBot (server-sent event stream) |
| POST | `/api/ai/diagnose` | ✓ | Plant Doctor `{ image(base64), mediaType, note }` |
| GET | `/api/ai/diagnoses` | ✓ | Recent checkups |
| POST | `/api/ai/recommend` | ✓ | Plant Matchmaker |
| POST | `/api/ai/care-plan` | ✓ | 7-day AI care plan for your garden |

Send the token as `Authorization: Bearer <token>`.

## Notes

- **Video:** the care guide expects `client/public/assets/care-tip.mp4`. It wasn't in the original project, so add your own clip there.
- **Audio:** the original page pointed at `watering-chime.wav`, but the file shipped is `watering-chime.mp3`; this version uses the `.mp3`.
- **Remember me** keeps you logged in across browser restarts (token in `localStorage`); unchecked, the session lasts until the tab closes.
- Guests can browse everything; saving favourites, liking and posting require an account.

## Author

**Dhanushree N** — B.Tech Information Technology, Academic Project – Web Technologies

## Deployment (Vercel + Render + MongoDB Atlas)

1. **Database** — create a free MongoDB Atlas cluster, a database user, and allow network access from `0.0.0.0/0`. Copy the connection string (add `/plantverse` before the `?`).
2. **Backend on Render** — push this repo to GitHub → *New → Web Service* → Root Directory `server`, Build `npm install`, Start `npm start`, Health Check Path `/api/health`. Environment variables: `MONGO_URI`, `JWT_SECRET` (long random string), `CLIENT_URL` (your Vercel URL, no trailing slash), `GEMINI_API_KEY`, optionally `GEMINI_MODEL`. (`render.yaml` is included if you prefer a Blueprint.) The catalogue seeds itself on first start.
3. **Frontend on Vercel** — *Add New → Project* → import the repo → Root Directory `client`, Framework *Vite*. Add the environment variable `VITE_API_URL` = your Render URL (no trailing slash), then deploy.
4. Go back to Render and make sure `CLIENT_URL` exactly matches the Vercel URL; redeploy if you changed it.

`CLIENT_URL` accepts several origins separated by commas (e.g. your custom domain plus the `vercel.app` URL). Render's free tier sleeps after ~15 minutes idle, so the first request after a pause can take ~30–60 seconds.
