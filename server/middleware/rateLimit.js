/** Tiny in-memory rate limiter (per user, or per IP for guests). Fine for a single
 *  server process; swap for Redis-backed limiting if you scale out. */
export function rateLimit({ windowMs = 60_000, max = 20 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = String(req.user?._id || req.ip);
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      const retry = Math.ceil((windowMs - (now - recent[0])) / 1000);
      res.set("Retry-After", String(retry));
      return res.status(429).json({ message: `You're going a little fast — try again in ${retry}s.` });
    }
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
    next();
  };
}
