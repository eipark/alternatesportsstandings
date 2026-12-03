/* Card image URLs carry the format, download flag and version in the path, not the query string:
   Netlify's CDN caches route responses with a cache key that ignores most query parameters,
   so ?format=post and ?format=og would otherwise share one cached image. */
export type CardFormat = "og" | "post" | "story";

/** Path tail for a card: [v-<ver>/]<format>[-dl].png */
export function cardTail(format: CardFormat, download = false, ver?: string) {
  return `${ver ? `v-${ver}/` : ""}${format}${download ? "-dl" : ""}.png`;
}

/** Split a card route's segments into the view part and the format, download and version tail.
 *  Old query-string URLs (?format=&download=) still work. */
export function parseCardTail(segs: string[], q: URLSearchParams) {
  const rest = [...segs];
  let format = q.get("format") ?? undefined;
  let download = !!q.get("download");
  const m = rest.length ? /^(og|post|story)(-dl)?\.png$/.exec(rest[rest.length - 1]) : null;
  if (m) { rest.pop(); format = m[1]; download = download || !!m[2]; }
  if (rest.length && rest[rest.length - 1].startsWith("v-")) rest.pop();
  return { rest, format, download };
}
