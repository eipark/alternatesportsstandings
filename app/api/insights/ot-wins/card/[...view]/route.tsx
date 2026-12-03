import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fromSlug } from "@/lib/otPlayoffs";
import { OT_SIZES, teamCard, verdictCard, type OtFormat } from "@/lib/otCards";

export const runtime = "nodejs";

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 600 | 700 | 800; style: "normal" }[]> | null = null;
function loadFonts() {
  const dir = join(process.cwd(), "assets/fonts");
  fonts ??= Promise.all([
    ["Barlow Condensed", "barlow-condensed-latin-600-normal.woff", 600],
    ["Barlow Condensed", "barlow-condensed-latin-800-normal.woff", 800],
    ["Barlow", "barlow-latin-500-normal.woff", 500],
    ["Barlow", "barlow-latin-700-normal.woff", 700],
  ].map(async ([name, file, weight]) => ({ name: name as string, data: await readFile(join(dir, file as string)), weight: weight as 600, style: "normal" as const })));
  return fonts;
}

/** /api/insights/ot-wins/card/verdict | /team/2010-phx  ?format=og|post&download=1 */
export async function GET(req: Request, ctx: { params: Promise<{ view: string[] }> }) {
  const { view } = await ctx.params;
  const url = new URL(req.url);
  const f = url.searchParams.get("format");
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
      ...(url.searchParams.get("download") ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
    },
  });
}
