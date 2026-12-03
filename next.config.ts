import type { NextConfig } from "next";
// A short id that changes on every deploy, so link previews refetch share images after a redesign.
const BUILD_ID = (process.env.COMMIT_REF || Date.now().toString(36)).slice(0, 7);
const config: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
  // fonts for /api/card are read from disk at request time
  outputFileTracingIncludes: { "/api/**": ["./assets/fonts/**"] },
};
export default config;
