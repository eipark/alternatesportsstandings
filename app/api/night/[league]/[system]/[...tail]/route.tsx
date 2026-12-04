import { ImageResponse } from "next/og";
import { getLeague } from "@/lib/leagues";
import { parseSystem } from "@/lib/systems";
import { loadFonts } from "@/lib/fonts";
import { cardLogos } from "@/lib/logos";
import { isDate, nightReport } from "@/lib/night";
import { renderNightCard } from "@/lib/nightCards";
import { SIZES } from "@/lib/cards";

export const runtime = "nodejs";
export const revalidate = 3600;

/** /api/night/{league}/{system}/{date}/[v-{ver}/]{og|post}[-dl].png */
export async function GET(_req: Request, ctx: { params: Promise<{ league: string; system: string; tail: string[] }> }) {
  const { league: l, system: s, tail } = await ctx.params;
  const league = getLeague(l), sys = parseSystem(s);
  const [date, ...rest] = tail;
  const m = /^(og|post)(-dl)?\.png$/.exec(rest[rest.length - 1] ?? "");
  if (!league?.night || !sys || !date || !isDate(date) || !m) return new Response("Not found", { status: 404 });
  const night = await league.night(date);
  if (!night || !night.games.length) return new Response("No games that night", { status: 404 });
  const r = nightReport(league, night, sys.w);
  const format = m[1] as "og" | "post";
  const el = renderNightCard(r, sys, format, await cardLogos(r.data.teams));
  const [width, height] = SIZES[format];
  return new ImageResponse(el, {
    width,
    height,
    fonts: await loadFonts(),
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      ...(m[2] ? { "Content-Disposition": `attachment; filename="${l}-${sys.slug}-${date}-${format}.png"` } : {}),
    },
  });
}
