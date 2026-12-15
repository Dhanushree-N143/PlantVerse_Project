// Thin fetch wrapper for the Express API. Token lives in localStorage
// ("Remember me") or sessionStorage (this tab only).
const TOKEN_KEY = "plantverse_token";
// Empty in development (Vite proxies /api). On Vercel, set VITE_API_URL to the Render backend URL.
const BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY),
  set(token, remember) {
    this.clear();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError("Can't reach the PlantVerse server. Is it running?", 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || "Something went wrong.", res.status, data.errors);
  return data;
}

const qs = (o) => {
  const p = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== 1);
  return p.length ? `?${new URLSearchParams(p)}` : "";
};

export const api = {
  // auth
  login: (body) => request("/auth/login", { method: "POST", body }),
  register: (body) => request("/auth/register", { method: "POST", body }),
  me: () => request("/auth/me"),
  // plants
  plants: (params = {}) => request(`/plants?${new URLSearchParams(params)}`),
  plant: (slug) => request(`/plants/${encodeURIComponent(slug)}`),
  // favourites
  favorites: () => request("/favorites"),
  toggleFavorite: (slug) => request(`/favorites/${encodeURIComponent(slug)}`, { method: "POST" }),
  // community
  posts: (view) => request(`/posts${view ? `?view=${view}` : ""}`),
  createPost: (text) => request("/posts", { method: "POST", body: { text } }),
  likePost: (id) => request(`/posts/${id}/like`, { method: "POST" }),
  deletePost: (id) => request(`/posts/${id}`, { method: "DELETE" }),
  // garden
  garden: (factor) => request(`/garden${qs({ factor })}`),
  addToGarden: (plantSlug, nickname, factor) => request(`/garden${qs({ factor })}`, { method: "POST", body: { plantSlug, nickname } }),
  waterPlant: (id, factor) => request(`/garden/${id}/water${qs({ factor })}`, { method: "POST" }),
  removeFromGarden: (id) => request(`/garden/${id}`, { method: "DELETE" }),
  // AI
  aiStatus: () => request("/ai/status"),
  diagnose: (body) => request("/ai/diagnose", { method: "POST", body }),
  diagnoses: () => request("/ai/diagnoses"),
  recommend: (body) => request("/ai/recommend", { method: "POST", body }),
  carePlan: (weather) => request("/ai/care-plan", { method: "POST", body: { weather } }),
  // weather
  weather: (lat, lng) => request(`/weather?lat=${lat}&lng=${lng}`),
  // climate (geolocation)
  climate: (lat, lng) => request(`/climate?lat=${lat}&lng=${lng}&month=${new Date().getMonth()}`),
};

/** Streams PlantBot's reply. Calls onText(chunk) for each piece of text. */
export async function streamChat(messages, context, onText, signal) {
  const headers = { "Content-Type": "application/json" };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${BASE}/api/ai/chat`, { method: "POST", headers, body: JSON.stringify({ messages, context }), signal });
  } catch (err) {
    if (err.name === "AbortError") return;
    throw new ApiError("Can't reach the PlantVerse server. Is it running?", 0);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new ApiError(data.message || "PlantBot is unavailable right now.", res.status);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop();
      for (const evt of events) {
        if (!evt.startsWith("data:")) continue;
        const payload = JSON.parse(evt.slice(5).trim());
        if (payload.error) throw new ApiError(payload.error, 502);
        if (payload.text) onText(payload.text);
      }
    }
  } catch (err) {
    if (err.name !== "AbortError") throw err;
  }
}
