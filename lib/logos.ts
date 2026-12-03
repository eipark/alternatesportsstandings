import type { Team } from "./types";

const cache = new Map<string, Promise<string | null>>();

/** Fetch a logo and return it as a data URI that next/og can embed. Null if it can't be loaded. */
function dataUri(url: string): Promise<string | null> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000) })
      .then(async (r) => {
        if (!r.ok) return null;
        const type = r.headers.get("content-type")?.split(";")[0] || "image/svg+xml";
        return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
      })
      .catch(() => null);
    p.then((v) => v === null && cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** Dark-background logos for the given teams, keyed by abbreviation. Missing logos are left out. */
export async function cardLogos(teams: Team[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await Promise.all(teams.map(async (t) => {
    const uri = t.logo && (await dataUri(t.logo.dark));
    if (uri) out[t.ab] = uri;
  }));
  return out;
}
