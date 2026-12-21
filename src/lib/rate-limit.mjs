// A small fixed-window limiter for the paths worth protecting from guessing:
// sign-in, and the admin mutations that move money or permissions. It lives in
// the instance's memory, so it is a speed bump rather than a wall: with several
// instances a caller gets that many windows. It still turns an unlimited guess
// into a handful per window, and it costs nothing to keep.
const buckets = new Map();

export function rateLimit(key, { limit = 8, windowMs = 10 * 60 * 1000, now = Date.now() } = {}) {
  const entry = buckets.get(key);
  if (!entry || now >= entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterMs: 0 };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, retryAfterMs: Math.max(0, entry.resetAt - now) };
  }
  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count, retryAfterMs: 0 };
}

export function resetRateLimit(key) {
  buckets.delete(key);
}
