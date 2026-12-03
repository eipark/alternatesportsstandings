import { ImageResponse } from "next/og";
import { loadFonts } from "@/lib/fonts";
import { cardLogos } from "@/lib/logos";
import { parseCardTail, resolve } from "@/lib/view";
import { cardSize, renderCard, SIZES, type Format } from "@/lib/cards";

export const runtime = "nodejs";
export const revalidate = 1800;

export async function GET(req: Request, ctx: { params: Promise<{ league: string; system: string; view: string[] }> }) {
  const { league: l, system: s, view: segs } = await ctx.params;
  const url = new URL(req.url);
  const { rest: view, format: f, download } = parseCardTail(segs, url.searchParams);
  const v = view[0] === "league" ? [] : view;
  const r = resolve(l, s, v);
  if (!r) return new Response("Not found", { status: 404 });
  const format: Format = f && f in SIZES ? (f as Format) : "og";
  const data = await r.league.load();
  const rv = r.view;
  const shown = rv.kind === "team" ? data.teams.filter((t) => t.ab === rv.team) : data.teams.filter(r.league.scopes.find((s) => s.id === rv.scope)!.filter);
  const el = renderCard(data, r.system, rv, format, await cardLogos(shown));
  if (!el) return new Response("Unknown team", { status: 404 });
  const [width, height] = cardSize(r.view, format);
  const name = `${l}-${r.system.slug}-${r.view.kind === "team" ? r.view.team.toLowerCase() : r.view.scope}-${format}.png`;
  return new ImageResponse(el, {
    width,
    height,
    fonts: await loadFonts(),
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
      // Old ?format= URLs: make the CDN key on the query string too.
      "Netlify-Vary": "query",
      ...(download ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
    },
  });
}
