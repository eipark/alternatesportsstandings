import type { NextConfig } from "next";
const config: NextConfig = {
  // fonts for /api/card are read from disk at request time
  outputFileTracingIncludes: { "/api/card/**": ["./assets/fonts/**"] },
};
export default config;
