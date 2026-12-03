import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";

/** Share images under /api/card stay crawlable: X and others honour robots.txt when fetching previews. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/stats", "/api/stats", "/api/t"] }],
    sitemap: abs("/sitemap.xml"),
  };
}
