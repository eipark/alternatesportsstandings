import { createHash, timingSafeEqual } from "node:crypto";

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Stats are private: they need ?key= (or a Bearer token) matching the STATS_KEY env var. */
export function statsAllowed(key: string | null | undefined): boolean {
  const want = process.env.STATS_KEY;
  if (!want || !key) return false;
  return timingSafeEqual(digest(key), digest(want)); // constant-time, so the key can't be guessed by timing
}
