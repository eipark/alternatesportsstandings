import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { resolve } from "@/lib/view";
import { cardSize, renderCard, SIZES, type Format } from "@/lib/cards";

export const runtime = "nodejs";
export const revalidate = 1800;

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

export async function GET(req: Request, ctx: { params: Promise<{ league: string; system: string; view: string[] }> }) {
  const { league: l, system: s, view } = await ctx.params;
  const v = view[0] === "league" ? [] : view;
  const r = resolve(l, s, v);
  if (!r) return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const f = url.searchParams.get("format");
  const format: Format = f && f in SIZES ? (f as Format) : "og";
  const data = await r.league.load();
  const el = renderCard(data, r.system, r.view, format);
  if (!el) return new Response("Unknown team", { status: 404 });
  const [width, height] = cardSize(r.view, format);
  const name = `${l}-${r.system.slug}-${r.view.kind === "team" ? r.view.team.toLowerCase() : r.view.scope}-${format}.png`;
  return new ImageResponse(el, {
    width,
    height,
    fonts: await loadFonts(),
    headers: {
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
      ...(url.searchParams.get("download") ? { "Content-Disposition": `attachment; filename="${name}"` } : {}),
    },
  });
}
