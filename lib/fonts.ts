import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Font = { name: string; data: Buffer; weight: 500 | 700 | 800 | 900; style: "normal" };
let fonts: Promise<Font[]> | null = null;

/** Scoreboard fonts for next/og share cards: Doto (dot-matrix display) and Inter (text).
    Server-only; reads from assets/fonts (traced in next.config.ts). */
export function loadFonts(): Promise<Font[]> {
  const dir = join(process.cwd(), "assets/fonts");
  const list: [string, string, Font["weight"]][] = [
    ["Doto", "doto-700.ttf", 700],
    ["Doto", "doto-900.ttf", 900],
    ["Inter", "inter-500.ttf", 500],
    ["Inter", "inter-700.ttf", 700],
  ];
  fonts ??= Promise.all(list.map(async ([name, file, weight]) => ({ name, data: await readFile(join(dir, file)), weight, style: "normal" as const })));
  return fonts;
}
