/**
 * Fixed-window limiter for failed logins. In-memory, so it is per server instance (best effort on serverless).
 * A shared store (Upstash/Redis or Vercel WAF rate limit) is needed for a hard global limit.
 */
export type Limiter = {
  blocked(key: string, now?: number): number; // seconds until retry, 0 if allowed
  fail(key: string, now?: number): void;
  reset(key: string): void;
};

export function createLimiter(max = 10, windowMs = 15 * 60_000, maxKeys = 5000): Limiter {
  const hits = new Map<string, { count: number; start: number }>();
  return {
    blocked(key, now = Date.now()) {
      const h = hits.get(key);
      if (!h) return 0;
      if (now - h.start >= windowMs) { hits.delete(key); return 0; }
      return h.count >= max ? Math.ceil((h.start + windowMs - now) / 1000) : 0;
    },
    fail(key, now = Date.now()) {
      const h = hits.get(key);
      if (!h || now - h.start >= windowMs) {
        if (hits.size >= maxKeys) hits.delete(hits.keys().next().value as string); // bound memory
        hits.set(key, { count: 1, start: now });
      } else h.count++;
    },
    reset(key) { hits.delete(key); },
  };
}
