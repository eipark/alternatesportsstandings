/** Stats are private: they need ?key= (or a Bearer token) matching the STATS_KEY env var. */
export function statsAllowed(key: string | null | undefined): boolean {
  const want = process.env.STATS_KEY;
  return !!want && !!key && key === want;
}
