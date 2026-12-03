import { ImageResponse } from "next/og";
import { loadFonts } from "@/lib/fonts";
import { parseCardTail } from "@/lib/view";
import { fromSlug } from "@/lib/otPlayoffs";
import { OT_SIZES, teamCard, verdictCard, type OtFormat } from "@/lib/otCards";

export const runtime = "nodejs";

/** /api/insights/ot-wins/card/verdict | /team/2010-phx  ?format=og|post&download=1 */
export async function GET(req: Request, ctx: { params: Promise<{ view: string[] }> }) {
  const url = new URL(req.url);
  const { rest: view, format: f, download } = parseCardTail((await ctx.params).view, url.searchParams);
  const format: OtFormat = f && f in OT_SIZES ? (f as OtFormat) : "og";
  let el, name;
  if (view.length === 1 && view[0] === "verdict") { el = verdictCard(format); name = `nhl-ot-fools-gold-${format}.png`; }
  else if (view.length === 2 && view[0] === "team") {
    const t = fromSlug(view[1]);
    if (!t || t.roundsWon < 0) return new Response("Not found", { status: 404 });
    el = teamCard(t, format); name = `nhl-${view[1]}-ot-check-${format}.png`;
  } else return new Response("Not found", { status: 404 });
  const [width, height] = OT_SIZES[format];
  return new ImageResponse(el, {
    width, height, fonts: await loadFonts(),
    headers: {
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "Netlify-Vary": "query",
      ...(download ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
    },
  });
}
