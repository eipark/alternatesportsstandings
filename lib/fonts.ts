import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Font = { name: string; data: Buffer; weight: 500 | 600 | 700 | 800; style: "normal" };
let fonts: Promise<Font[]> | null = null;

/** Barlow fonts for next/og share cards. Server-only; reads from assets/fonts (traced in next.config.ts). */
export function loadFonts(): Promise<Font[]> {
  const dir = join(process.cwd(), "assets/fonts");
  const list: [string, string, Font["weight"]][] = [
    ["Barlow Condensed", "barlow-condensed-latin-600-normal.woff", 600],
    ["Barlow Condensed", "barlow-condensed-latin-800-normal.woff", 800],
    ["Barlow", "barlow-latin-500-normal.woff", 500],
    ["Barlow", "barlow-latin-700-normal.woff", 700],
  ];
  fonts ??= Promise.all(list.map(async ([name, file, weight]) => ({ name, data: await readFile(join(dir, file)), weight, style: "normal" as const })));
  return fonts;
}
