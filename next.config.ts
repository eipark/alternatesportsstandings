import type { NextConfig } from "next";
// A short id that changes on every deploy, so link previews refetch share images after a redesign.
const BUILD_ID = (process.env.COMMIT_REF || Date.now().toString(36)).slice(0, 7);
const config: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // fonts for /api/card are read from disk at request time
  outputFileTracingIncludes: { "/api/**": ["./assets/fonts/**"] },
  // The private stats page and API: never indexed, cached, or leaked via the Referer header.
  async headers() {
    const priv = [
      { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Cache-Control", value: "private, no-store" },
    ];
    return [{ source: "/stats", headers: priv }, { source: "/api/stats", headers: priv }];
  },
};
export default config;
